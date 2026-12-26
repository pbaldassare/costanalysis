-- Delegation applies only to the owner's Cost Analysis workspace.
create table cost_analysis.workspace_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_id<>owner_id)
);
create index workspace_admins_owner on cost_analysis.workspace_admins(owner_id);
alter table cost_analysis.workspace_admins enable row level security;
revoke all on cost_analysis.workspace_admins from public, anon, authenticated;
grant select on cost_analysis.workspace_admins to authenticated;
create policy read_own_delegation on cost_analysis.workspace_admins for select to authenticated
  using (user_id=(select auth.uid()));

create function cost_analysis.workspace_owner() returns uuid
language sql stable security invoker set search_path='' as $$
  select coalesce((select owner_id from cost_analysis.workspace_admins where user_id=auth.uid()),auth.uid());
$$;
revoke all on function cost_analysis.workspace_owner() from public,anon;
grant execute on function cost_analysis.workspace_owner() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['entries','projects','clients','tasks','income','project_items','cost_shares'] loop
    execute format('alter table cost_analysis.%I alter column owner_id set default cost_analysis.workspace_owner()', t);
    execute format('alter policy %I on cost_analysis.%I
      using (owner_id=(select cost_analysis.workspace_owner()))
      with check (owner_id=(select cost_analysis.workspace_owner()))', 'own_' || t, t);
  end loop;
end $$;
alter policy read_own_gmail_expenses on cost_analysis.gmail_expenses
  using (owner_id=(select cost_analysis.workspace_owner()));

create or replace function public.cost_analysis_portfolio(entity text default '',action text default 'list', item jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  r cost_analysis.project_items;
  inc cost_analysis.income;
  doc uuid;
begin
 if action='list' then null;
 elsif action is null or action not in ('add','edit','delete') then raise exception 'Invalid action';
 elsif entity='items' then
   r:=jsonb_populate_record(null::cost_analysis.project_items,item);
   if action='add' then
     insert into cost_analysis.project_items(project,kind,name,notes,deadline,progress,url,day,closed_on,cents,currency)
       values(r.project,r.kind,r.name,r.notes,r.deadline,coalesce(r.progress,0),r.url,r.day,r.closed_on,r.cents,r.currency);
   elsif action='edit' then
     update cost_analysis.project_items set name=r.name,notes=r.notes,deadline=r.deadline,progress=coalesce(r.progress,0),url=r.url,
       day=r.day,closed_on=r.closed_on,cents=r.cents,currency=r.currency where id=r.id and kind=r.kind;
   else delete from cost_analysis.project_items where id=r.id;
   end if;
   if not found then raise exception 'Missing item'; end if;
 elsif entity='income' then
   inc:=jsonb_populate_record(null::cost_analysis.income,item);
   if action='add' then
     insert into cost_analysis.income(project,name,day,cents,status,currency,notes,tax)
       values(inc.project,inc.name,inc.day,inc.cents,inc.status,inc.currency,inc.notes,coalesce(inc.tax,0));
   elsif action='edit' then
     update cost_analysis.income set name=inc.name,day=inc.day,cents=inc.cents,status=inc.status,currency=inc.currency,notes=inc.notes,tax=coalesce(inc.tax,0) where id=inc.id;
   else delete from cost_analysis.income where id=inc.id;
   end if;
   if not found then raise exception 'Missing income'; end if;
 elsif entity='shares' then
   doc:=(item->>'expense')::uuid;
   perform pg_advisory_xact_lock(hashtextextended(cost_analysis.workspace_owner()::text||doc::text,0));
   if not exists(select 1 from cost_analysis.gmail_expenses where id=doc) then raise exception 'Missing expense'; end if;
   delete from cost_analysis.cost_shares where expense=doc;
   if action<>'delete' then
     insert into cost_analysis.cost_shares(expense,project,basis)
       select doc,s.project,s.basis from jsonb_to_recordset(item->'shares') s(project text,basis integer);
     if (select coalesce(sum(basis),0) from cost_analysis.cost_shares where expense=doc)<>10000 then raise exception 'Invalid total'; end if;
   end if;
 elsif entity in ('clients','tasks','projects','entries') then
   perform public.cost_analysis_workspace(entity,action,item);
 else raise exception 'Invalid entity';
 end if;
 return public.cost_analysis_workspace() || jsonb_build_object(
   'isWorkspaceAdmin',cost_analysis.workspace_owner()<>auth.uid(),
   'gmail',public.cost_analysis_gmail_expenses(),
   'items',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name) from cost_analysis.project_items x),'[]'::jsonb),
   'shares',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by project) from cost_analysis.cost_shares x),'[]'::jsonb));
end $$;
revoke all on function public.cost_analysis_portfolio(text,text,jsonb) from public,anon,service_role;
grant execute on function public.cost_analysis_portfolio(text,text,jsonb) to authenticated;
