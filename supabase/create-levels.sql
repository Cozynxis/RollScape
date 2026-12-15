begin;
-- Keep an admin-only draft and an explicit tested/release snapshot separate.
create table public.custom_levels (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(btrim(name)) between 1 and 60),
 definition jsonb not null check(jsonb_typeof(definition)='object' and octet_length(definition::text)<=600000),
 updated_at timestamptz not null default now()
);
create table public.custom_level_builds (
 level_id uuid primary key references public.custom_levels(id) on delete restrict,
 level_key text generated always as ('custom:'||level_id::text) stored unique,
 name text not null check(length(btrim(name)) between 1 and 60),
 definition jsonb not null check(jsonb_typeof(definition)='object' and octet_length(definition::text)<=600000),
 updated_at timestamptz not null default now()
);
alter table public.custom_levels enable row level security;
alter table public.custom_level_builds enable row level security;
revoke all on public.custom_levels,public.custom_level_builds from public,anon,authenticated;
grant select,insert,update,delete on public.custom_levels,public.custom_level_builds to authenticated;
grant select on public.custom_level_builds to anon;
grant all on public.custom_levels,public.custom_level_builds to service_role;
create policy custom_levels_admin on public.custom_levels for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true')
 with check ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true');
create policy custom_builds_admin on public.custom_level_builds for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true')
 with check ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true');
create policy custom_builds_released on public.custom_level_builds for select to anon,authenticated
 using (exists(select 1 from public.level_release_cards c join public.level_release_schedule s on s.id=c.release_id
 where c.level_key=custom_level_builds.level_key and s.published and s.launch_enabled and s.release_at<=now()));
alter table public.level_release_cards drop constraint level_release_cards_level_key_check;
alter table public.level_release_cards add constraint level_release_cards_level_key_check
 check (level_key in ('Desert','Seaworld','Space','Halloween') or level_key ~ '^custom:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
-- Require an actual release build before a custom schedule may be saved.
create function public.check_custom_release_build() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.level_key like 'custom:%' and not exists(select 1 from public.custom_level_builds b where b.level_key=new.level_key) then
   raise exception 'Prepare a release build in Create first';
 end if;
 return new;
end $$;
create trigger require_custom_build before insert or update of level_key on public.level_release_cards for each row execute function public.check_custom_release_build();
create function public.prevent_linked_build_delete() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.level_release_cards c where c.level_key=old.level_key) then
   raise exception 'Remove the linked release schedule before deleting this build';
 end if;
 return old;
end $$;
create trigger protect_linked_build before delete on public.custom_level_builds for each row execute function public.prevent_linked_build_delete();
-- Snapshot the current draft. Publishing its release schedule remains a separate action.
create function public.rollscape_prepare_custom_build(p_id uuid) returns text language plpgsql security invoker set search_path='' as $$
declare d public.custom_levels%rowtype;
begin
 if coalesce(auth.jwt()->'app_metadata'->>'rollscape_admin','false')<>'true' then raise exception 'Admin access required' using errcode='42501';end if;
 select * into strict d from public.custom_levels where id=p_id;
 insert into public.custom_level_builds(level_id,name,definition,updated_at) values(d.id,d.name,d.definition,now())
 on conflict(level_id) do update set name=excluded.name,definition=excluded.definition,updated_at=now();
 return 'custom:'||d.id::text;
end $$;
revoke all on function public.rollscape_prepare_custom_build(uuid) from public,anon;
grant execute on function public.rollscape_prepare_custom_build(uuid) to authenticated;
commit;
