-- RollScape release planner. Schedule and secret artwork have separate RLS boundaries.
begin;
create table if not exists public.level_release_schedule (
 id uuid primary key default gen_random_uuid(),
 teaser_at timestamptz not null,
 countdown_at timestamptz not null,
 reveal_at timestamptz not null,
 release_at timestamptz not null,
 published boolean not null default false,
 launch_enabled boolean not null default true,
 updated_at timestamptz not null default now(),
 check (teaser_at <= countdown_at and countdown_at <= reveal_at and reveal_at <= release_at)
);
create table if not exists public.level_release_cards (
 release_id uuid primary key references public.level_release_schedule(id) on delete cascade,
 level_key text not null unique check (level_key in ('Desert','Seaworld','Space','Halloween')),
 title text not null check (length(btrim(title)) between 1 and 80),
 description text not null default '' check (length(description) <= 500),
 cover text check (cover is null or (length(cover) <= 1050000 and cover ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$')),
 updated_at timestamptz not null default now()
);
alter table public.level_release_schedule enable row level security;
alter table public.level_release_cards enable row level security;
revoke all on public.level_release_schedule, public.level_release_cards from public, anon, authenticated;
grant select on public.level_release_schedule, public.level_release_cards to anon, authenticated;
grant insert, update, delete on public.level_release_schedule, public.level_release_cards to authenticated;
grant all on public.level_release_schedule, public.level_release_cards to service_role;
create policy release_schedule_public on public.level_release_schedule for select to anon, authenticated
 using (published and teaser_at <= now());
create policy release_schedule_admin on public.level_release_schedule for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'rollscape_admin') = 'true')
 with check ((select auth.jwt()->'app_metadata'->>'rollscape_admin') = 'true');
create policy release_cards_public on public.level_release_cards for select to anon, authenticated
 using (exists (select 1 from public.level_release_schedule s where s.id = release_id and s.published and s.reveal_at <= now()));
create policy release_cards_admin on public.level_release_cards for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'rollscape_admin') = 'true')
 with check ((select auth.jwt()->'app_metadata'->>'rollscape_admin') = 'true');

-- RLS masks content before reveal. No elevated privileges are used.
create or replace function public.rollscape_release_feed() returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object('server_now',now(),'releases',coalesce(jsonb_agg(
   jsonb_build_object('id',s.id,'teaser_at',s.teaser_at,'countdown_at',s.countdown_at,'reveal_at',s.reveal_at,
    'release_at',s.release_at,'launch_enabled',s.launch_enabled,
    'stage',case when now() >= s.release_at then 'released' when now() >= s.reveal_at then 'revealed'
        when now() >= s.countdown_at then 'countdown' else 'teaser' end,
    'card',case when c.release_id is not null then jsonb_build_object('level_key',c.level_key,'title',c.title,
      'description',c.description,'has_cover',c.cover is not null,'updated_at',c.updated_at) else null end)
   order by s.release_at,s.id),'[]'::jsonb))
 from public.level_release_schedule s
 left join public.level_release_cards c on c.release_id=s.id and s.reveal_at<=now()
 where s.published and s.teaser_at<=now();
$$;
revoke all on function public.rollscape_release_feed() from public;
grant execute on function public.rollscape_release_feed() to anon, authenticated;

-- Save both tables atomically; RLS and the explicit admin check also protect direct calls.
create or replace function public.rollscape_save_release(payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare rid uuid := coalesce(nullif(payload->>'id','')::uuid,gen_random_uuid());
begin
 if coalesce(auth.jwt()->'app_metadata'->>'rollscape_admin','false') <> 'true' then
   raise exception 'Admin access required' using errcode='42501';
 end if;
 insert into public.level_release_schedule(id,teaser_at,countdown_at,reveal_at,release_at,published,launch_enabled,updated_at)
 values(rid,(payload->>'teaser_at')::timestamptz,(payload->>'countdown_at')::timestamptz,
 (payload->>'reveal_at')::timestamptz,(payload->>'release_at')::timestamptz,
 (payload->>'published')::boolean,(payload->>'launch_enabled')::boolean,now())
 on conflict(id) do update set teaser_at=excluded.teaser_at,countdown_at=excluded.countdown_at,
 reveal_at=excluded.reveal_at,release_at=excluded.release_at,published=excluded.published,
 launch_enabled=excluded.launch_enabled,updated_at=now();
 insert into public.level_release_cards(release_id,level_key,title,description,cover,updated_at)
 values(rid,payload->>'level_key',btrim(payload->>'title'),coalesce(payload->>'description',''),payload->>'cover',now())
 on conflict(release_id) do update set level_key=excluded.level_key,title=excluded.title,
 description=excluded.description,cover=excluded.cover,updated_at=now();
 return rid;
end $$;
revoke all on function public.rollscape_save_release(jsonb) from public, anon;
grant execute on function public.rollscape_save_release(jsonb) to authenticated;

-- Initial plan: fixed Amsterdam-local dates, not a relative timer.
with s as (
 insert into public.level_release_schedule(id,teaser_at,countdown_at,reveal_at,release_at,published,launch_enabled)
 values ('cbdbdde4-b7b9-459c-a5c9-9357c5c6e8ac','2026-12-14 17:00 Europe/Amsterdam',
 '2026-12-14 17:00 Europe/Amsterdam','2026-12-17 17:00 Europe/Amsterdam',
 '2026-12-21 12:00 Europe/Amsterdam',true,true)
 on conflict (id) do nothing returning id
)
insert into public.level_release_cards(release_id,level_key,title,description)
 select id,'Space','Space','Explore a new world beyond the stars.' from s;
commit;
