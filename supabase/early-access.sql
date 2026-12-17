begin;
create table if not exists public.level_early_access (
 player_id uuid not null references auth.users(id) on delete cascade,
 release_id uuid not null references public.level_release_schedule(id) on delete cascade,
 granted_at timestamptz not null default now(),
 primary key (player_id,release_id)
);
alter table public.level_early_access enable row level security;
revoke all on public.level_early_access from public,anon,authenticated;
grant select on public.level_early_access to anon,authenticated;
grant insert,delete on public.level_early_access to authenticated;
grant all on public.level_early_access to service_role;
create policy early_access_own on public.level_early_access for select to authenticated
 using (player_id=(select auth.uid()));
create policy early_access_admin on public.level_early_access for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true')
 with check ((select auth.jwt()->'app_metadata'->>'rollscape_admin')='true');

create policy release_schedule_early on public.level_release_schedule for select to authenticated
 using (published and launch_enabled and now()<release_at and exists(
 select 1 from public.level_early_access a where a.release_id=level_release_schedule.id and a.player_id=(select auth.uid())));
create policy release_cards_early on public.level_release_cards for select to authenticated
 using (exists(select 1 from public.level_release_schedule s join public.level_early_access a on a.release_id=s.id
 where s.id=level_release_cards.release_id and s.published and s.launch_enabled and now()<s.release_at and a.player_id=(select auth.uid())));
create policy custom_builds_early on public.custom_level_builds for select to authenticated
 using (exists(select 1 from public.level_release_cards c join public.level_release_schedule s on s.id=c.release_id
 join public.level_early_access a on a.release_id=s.id
 where c.level_key=custom_level_builds.level_key and s.published and s.launch_enabled and now()<s.release_at and a.player_id=(select auth.uid())));

-- Keep the public stage/timestamps intact. Only the authenticated recipient gets the private flag and card.
create or replace function public.rollscape_release_feed() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('server_now',now(),'releases',coalesce(jsonb_agg(
 jsonb_build_object('id',s.id,'teaser_at',s.teaser_at,'countdown_at',s.countdown_at,'reveal_at',s.reveal_at,
 'release_at',s.release_at,'launch_enabled',s.launch_enabled,'early_access',ea.allowed,
 'stage',case when now()>=s.release_at then 'released' when now()>=s.reveal_at then 'revealed'
 when now()>=s.countdown_at then 'countdown' else 'teaser' end,
 'card',case when c.release_id is not null then jsonb_build_object('level_key',c.level_key,'title',c.title,
 'description',c.description,'has_cover',c.cover is not null,'updated_at',c.updated_at) else null end)
 order by s.release_at,s.id),'[]'::jsonb))
 from public.level_release_schedule s
 cross join lateral (select s.launch_enabled and now()<s.release_at and exists(
 select 1 from public.level_early_access a where a.release_id=s.id and a.player_id=(select auth.uid())) as allowed) ea
 left join public.level_release_cards c on c.release_id=s.id and (s.reveal_at<=now() or ea.allowed)
 where s.published and (s.teaser_at<=now() or ea.allowed);
$$;

-- Replace one player's grants atomically, never changing the shared release schedule.
create or replace function public.rollscape_set_early_access(p_player uuid,p_releases uuid[]) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if coalesce(auth.jwt()->'app_metadata'->>'rollscape_admin','false')<>'true' then
 raise exception 'Admin access required' using errcode='42501'; end if;
 if not exists(select 1 from public.community_profiles where id=p_player) then raise exception 'Player not found'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_player::text,0));
 if exists(select 1 from unnest(coalesce(p_releases,array[]::uuid[])) as ids(rid)
 where not exists(select 1 from public.level_release_schedule s where s.id=ids.rid and s.published and s.launch_enabled and s.release_at>now())) then
 raise exception 'Only published, enabled upcoming releases can receive early access'; end if;
 delete from public.level_early_access where player_id=p_player and not (release_id=any(coalesce(p_releases,array[]::uuid[])));
 insert into public.level_early_access(player_id,release_id)
 select p_player, rid from unnest(coalesce(p_releases,array[]::uuid[])) as ids(rid) on conflict do nothing;
end $$;
revoke all on function public.rollscape_set_early_access(uuid,uuid[]) from public,anon;
grant execute on function public.rollscape_set_early_access(uuid,uuid[]) to authenticated;
commit;
