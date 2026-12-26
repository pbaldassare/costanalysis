-- Keep the existing per-owner policies and the portfolio response format.
alter table cost_analysis.project_items
  drop constraint project_items_kind_check,
  add constraint project_items_kind_check check (kind in ('goal','tool','note','issue','event','document','charge','budget')),
  add column day date,
  add column closed_on date,
  add column cents integer,
  add column currency text,
  add column origin text,
  add unique (owner_id,project,origin),
  add check (kind in ('goal','tool','document') or day is not null),
  add check (kind<>'budget' or deadline is null or deadline>=day),
  add check (closed_on is null or (kind='issue' and closed_on>=day)),
  add check ((kind in ('charge','budget') and cents is not null and cents>0 and currency is not null and currency in ('EUR','USD'))
     or (kind not in ('charge','budget') and cents is null and currency is null));

alter table cost_analysis.income
  drop constraint income_status_check,
  add constraint income_status_check check(status in ('Incassato','Da incassare','Da verificare')),
  add column tax integer not null default 0 check (tax>=0 and tax<cents),
  add column origin text,
  add unique(owner_id,origin);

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
