create table cost_analysis.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 120),
  email text,
  phone text,
  notes text,
  unique(owner_id,name)
);

alter table cost_analysis.clients enable row level security;
create policy own_clients on cost_analysis.clients for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on cost_analysis.clients from public, anon, authenticated;
grant select,insert,update,delete on cost_analysis.clients to authenticated;

create table cost_analysis.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 80),
  client text,
  status text not null check(status in ('Attivo','In pausa','Completato')),
  notes text,
  source text,
  unique(owner_id, source),
  unique(owner_id,name),
  foreign key(owner_id,client) references cost_analysis.clients(owner_id,name) on update cascade
);
create index projects_link on cost_analysis.projects(owner_id,client);
alter table cost_analysis.projects enable row level security;
create policy own_projects on cost_analysis.projects for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on cost_analysis.projects from public, anon, authenticated;
grant select,insert,update,delete on cost_analysis.projects to authenticated;

create table cost_analysis.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 2000),
  project text not null,
  status text not null check(status in ('Da fare','In corso','Completata')),
  priority text not null check(priority in ('P1','P2','P3','P4')),
  deadline date,
  notes text,
  source text,
  unique(owner_id, source),
  foreign key(owner_id, project) references cost_analysis.projects(owner_id, name) on update cascade
);
create index tasks_link on cost_analysis.tasks(owner_id,project);
alter table cost_analysis.tasks enable row level security;
create policy own_tasks on cost_analysis.tasks for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on cost_analysis.tasks from public, anon, authenticated;
grant select,insert,update,delete on cost_analysis.tasks to authenticated;

create table cost_analysis.income (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 200),
  project text not null,
  status text not null check(status in ('Incassato','Da incassare')),
  day date not null,
  cents integer not null check(cents>0),
  notes text,
  foreign key(owner_id, project) references cost_analysis.projects(owner_id, name) on update cascade
);
create index income_link on cost_analysis.income(owner_id,project);
alter table cost_analysis.income enable row level security;
create policy own_income on cost_analysis.income for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on cost_analysis.income from public, anon, authenticated;
grant select,insert,update,delete on cost_analysis.income to authenticated;

insert into cost_analysis.projects(owner_id,name,status)
select distinct owner_id,project,'Attivo' from cost_analysis.entries;
alter table cost_analysis.entries add constraint project_ref foreign key(owner_id,project)
references cost_analysis.projects(owner_id,name) on update cascade;

create function public.cost_analysis_workspace(entity text default '',action text default 'list', item jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  r_clients cost_analysis.clients;
  r_projects cost_analysis.projects;
  r_tasks cost_analysis.tasks;
  r_income cost_analysis.income;
begin
  if action='list' then null;
  elsif action is null or action not in ('add','edit','delete') then raise exception 'Invalid action';
  elsif entity='entries' then
    if action in ('add','edit') then
      insert into cost_analysis.projects(name,status) values (item->>'project','Attivo') on conflict(owner_id,name) do nothing;
    end if;
    perform public.cost_analysis_entries(action,item);
  elsif entity='clients' then
    r_clients:=jsonb_populate_record(null::cost_analysis.clients,item);
    if action='add' then
      insert into cost_analysis.clients(name,email,phone,notes) values (r_clients.name,r_clients.email,r_clients.phone,r_clients.notes);
    elsif action='edit' then
      update cost_analysis.clients set name=r_clients.name, email=r_clients.email, phone=r_clients.phone, notes=r_clients.notes
      where id=r_clients.id;
    else
      delete from cost_analysis.clients where id=r_clients.id;
    end if;
    if not found then raise exception 'Missing record'; end if;
  elsif entity='projects' then
    r_projects:=jsonb_populate_record(null::cost_analysis.projects,item);
    if action='add' then
      insert into cost_analysis.projects(name,client,status,notes,source) values (r_projects.name,r_projects.client,r_projects.status,r_projects.notes,r_projects.source);
    elsif action='edit' then
      update cost_analysis.projects set name=r_projects.name, client=r_projects.client, status=r_projects.status, notes=r_projects.notes
      where id=r_projects.id;
    else
      delete from cost_analysis.projects where id=r_projects.id;
    end if;
    if not found then raise exception 'Missing record'; end if;
  elsif entity='tasks' then
    r_tasks:=jsonb_populate_record(null::cost_analysis.tasks,item);
    if action='add' then
      insert into cost_analysis.tasks(name,project,status,priority,deadline,notes,source) values (r_tasks.name,r_tasks.project,r_tasks.status,r_tasks.priority,r_tasks.deadline,r_tasks.notes,r_tasks.source);
    elsif action='edit' then
      update cost_analysis.tasks set name=r_tasks.name, project=r_tasks.project, status=r_tasks.status, priority=r_tasks.priority, deadline=r_tasks.deadline, notes=r_tasks.notes
      where id=r_tasks.id;
    else
      delete from cost_analysis.tasks where id=r_tasks.id;
    end if;
    if not found then raise exception 'Missing record'; end if;
  elsif entity='income' then
    r_income:=jsonb_populate_record(null::cost_analysis.income,item);
    if action='add' then
      insert into cost_analysis.income(name,project,status,day,cents,notes) values (r_income.name,r_income.project,r_income.status,r_income.day,r_income.cents,r_income.notes);
    elsif action='edit' then
      update cost_analysis.income set name=r_income.name, project=r_income.project, status=r_income.status, day=r_income.day, cents=r_income.cents, notes=r_income.notes
      where id=r_income.id;
    else
      delete from cost_analysis.income where id=r_income.id;
    end if;
    if not found then raise exception 'Missing record'; end if;
  else raise exception 'Invalid entity';
  end if;
  return jsonb_build_object(
    'entries',public.cost_analysis_entries(),
    'clients',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name,id) from cost_analysis.clients x),'[]'::jsonb),
    'projects',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name,id) from cost_analysis.projects x),'[]'::jsonb),
    'tasks',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name,id) from cost_analysis.tasks x),'[]'::jsonb),
    'income',coalesce((select jsonb_agg(to_jsonb(x)-'owner_id' order by name,id) from cost_analysis.income x),'[]'::jsonb));
end $$;
revoke all on function public.cost_analysis_workspace(text,text,jsonb) from public,anon,service_role;
grant execute on function public.cost_analysis_workspace(text,text,jsonb) to authenticated;
