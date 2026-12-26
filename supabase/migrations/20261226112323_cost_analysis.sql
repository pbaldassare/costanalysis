create schema cost_analysis;
revoke all on schema cost_analysis from public, anon;
grant usage on schema cost_analysis to authenticated;

create table cost_analysis.entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider text not null check(length(trim(provider)) between 1 and 80),
  project text not null check(length(trim(project)) between 1 and 80),
  category text not null check(length(trim(category)) between 1 and 60),
  cents integer not null check(cents > 0),
  starts date not null,
  cadence text not null check(cadence in ('Mensile','Annuale','Una tantum')),
  ends date check(ends >= starts)
);
create index entries_owner on cost_analysis.entries(owner_id);
alter table cost_analysis.entries enable row level security;
create policy own_entries on cost_analysis.entries for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on cost_analysis.entries from public, anon, authenticated;
grant select,insert,update,delete on cost_analysis.entries to authenticated;

create function public.cost_analysis_entries(action text default 'list', item jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  r cost_analysis.entries;
begin
  r := jsonb_populate_record(null::cost_analysis.entries,item);
  if action='add' then
    insert into cost_analysis.entries(provider, project, category, cents, starts, cadence, ends)
    values(r.provider,r.project,r.category,r.cents,r.starts,r.cadence,r.ends);
  elsif action='edit' then
    update cost_analysis.entries set provider=r.provider, project=r.project, category=r.category,
      cents=r.cents, starts=r.starts, cadence=r.cadence, ends=r.ends where id=r.id;
    if not found then raise exception 'Missing entry'; end if;
  elsif action='delete' then
    delete from cost_analysis.entries where id=r.id;
    if not found then raise exception 'Missing entry'; end if;
  elsif action is distinct from 'list' then
    raise exception 'Invalid action';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(e)-'owner_id' order by starts desc,id)
    from cost_analysis.entries e), '[]'::jsonb);
end $$;
revoke all on function public.cost_analysis_entries(text,jsonb) from public, anon, service_role;
grant execute on function public.cost_analysis_entries(text,jsonb) to authenticated;
