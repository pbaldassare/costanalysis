alter table cost_analysis.projects add column todoist_checked_at timestamptz;
alter table cost_analysis.income add column currency text not null default 'EUR' check (currency in ('EUR','USD'));

create table cost_analysis.project_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 project text not null,
 kind text not null check(kind in ('goal','tool')),
 name text not null check(length(trim(name)) between 1 and 200),
 notes text,
 deadline date,
 progress integer not null default 0 check(progress between 0 and 100),
 url text check(url ~ '^https://'),
 foreign key(owner_id,project) references cost_analysis.projects(owner_id,name) on update cascade
);
create index items_link on cost_analysis.project_items(owner_id,project);
alter table cost_analysis.gmail_expenses add constraint expenses_owner_id unique(owner_id,id);
create table cost_analysis.cost_shares (
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 expense uuid not null,
 project text not null,
 basis integer not null check(basis between 1 and 10000),
 primary key(owner_id,expense,project),
 foreign key(owner_id,project) references cost_analysis.projects(owner_id,name) on update cascade,
 foreign key(owner_id,expense) references cost_analysis.gmail_expenses(owner_id,id) on delete cascade
);
create index shares_project on cost_analysis.cost_shares(owner_id,project);
alter table cost_analysis.project_items enable row level security;
revoke all on cost_analysis.project_items from public,anon,authenticated;
grant select,insert,update,delete on cost_analysis.project_items to authenticated;
create policy own_project_items on cost_analysis.project_items for all to authenticated
using (owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
alter table cost_analysis.cost_shares enable row level security;
revoke all on cost_analysis.cost_shares from public,anon,authenticated;
grant select,insert,update,delete on cost_analysis.cost_shares to authenticated;
create policy own_cost_shares on cost_analysis.cost_shares for all to authenticated
using (owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));

create function public.cost_analysis_portfolio(entity text default '',action text default 'list', item jsonb default '{}')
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
     insert into cost_analysis.project_items(project,kind,name,notes,deadline,progress,url)
       values(r.project,r.kind,r.name,r.notes,r.deadline,coalesce(r.progress,0),r.url);
   elsif action='edit' then
     update cost_analysis.project_items set name=r.name,notes=r.notes,deadline=r.deadline,progress=coalesce(r.progress,0),url=r.url where id=r.id;
   else delete from cost_analysis.project_items where id=r.id;
   end if;
   if not found then raise exception 'Missing item'; end if;
 elsif entity='income' then
   inc:=jsonb_populate_record(null::cost_analysis.income,item);
   if action='add' then
     insert into cost_analysis.income(project,name,day,cents,status,currency,notes)
       values(inc.project,inc.name,inc.day,inc.cents,inc.status,inc.currency,inc.notes);
   elsif action='edit' then
     update cost_analysis.income set name=inc.name,day=inc.day,cents=inc.cents,status=inc.status,currency=inc.currency,notes=inc.notes where id=inc.id;
   else delete from cost_analysis.income where id=inc.id;
   end if;
   if not found then raise exception 'Missing income'; end if;
 elsif entity='shares' then
   doc:=(item->>'expense')::uuid;
   perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||doc::text,0));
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
   'gmail',public.cost_analysis_gmail_expenses(),
   'items',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name) from cost_analysis.project_items x),'[]'::jsonb),
   'shares',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by project) from cost_analysis.cost_shares x),'[]'::jsonb));
end $$;
revoke all on function public.cost_analysis_portfolio(text,text,jsonb) from public,anon,service_role;
grant execute on function public.cost_analysis_portfolio(text,text,jsonb) to authenticated;
