alter table cost_analysis.entries add column kind text not null default 'Da analizzare'
  check(kind in ('Fisso','Variabile','Da analizzare'));

create or replace function public.cost_analysis_entries(action text default 'list', item jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  r cost_analysis.entries;
begin
  r := jsonb_populate_record(null::cost_analysis.entries,item);
  if action in ('add','edit') then
    insert into cost_analysis.projects(name,status) values (r.project,'Attivo')
      on conflict(owner_id,name) do nothing;
  end if;
  if action='add' then
    insert into cost_analysis.entries(provider, project, category, cents, starts, cadence, ends, kind)
    values(r.provider,r.project,r.category,r.cents,r.starts,r.cadence,r.ends,coalesce(r.kind,'Da analizzare'));
  elsif action='edit' then
    update cost_analysis.entries set provider=r.provider, project=r.project, category=r.category,
      cents=r.cents, starts=r.starts, cadence=r.cadence, ends=r.ends, kind=coalesce(r.kind,kind) where id=r.id;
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
