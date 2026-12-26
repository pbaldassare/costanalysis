create table cost_analysis.gmail_expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message_id text not null check(message_id ~ '^[0-9a-f]{12,32}$'),
  related_ids text[] not null default '{}',
  received_on date not null,
  document_on date not null,
  document_no text,
  provider text not null,
  description text not null,
  category text not null,
  kind text not null check(kind in ('Fisso','Variabile','Da analizzare')),
  currency text check(currency in ('EUR','USD')),
  cents integer,
  status text not null check(status in ('Pagato','Fatturato','Da verificare','Coperto da crediti','Rimborso','Senza importo','Proforma','A zero')),
  scope text not null check(scope in ('Progetti','Generali','Altre spese','Da verificare')),
  project text,
  suggestion text,
  evidence text,
  imported_at timestamptz not null default now(),
  unique(owner_id,message_id),
  unique(owner_id,provider,document_no),
  check((cents is null)=(status='Senza importo')),
  check(cents is null or currency is not null),
  check(cents is null or (cents<0)=(status='Rimborso')),
  foreign key(owner_id,project) references cost_analysis.projects(owner_id,name) on update cascade
);
create index gmail_expenses_project on cost_analysis.gmail_expenses(owner_id,project);
alter table cost_analysis.gmail_expenses enable row level security;
revoke all on cost_analysis.gmail_expenses from public, anon, authenticated;
grant select on cost_analysis.gmail_expenses to authenticated;
create policy read_own_gmail_expenses on cost_analysis.gmail_expenses for select to authenticated
using (owner_id=(select auth.uid()));
create function public.cost_analysis_gmail_expenses()
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(g)-'owner_id' order by document_on desc,provider,id),'[]'::jsonb)
  from cost_analysis.gmail_expenses g;
$$;
revoke all on function public.cost_analysis_gmail_expenses() from public,anon,service_role;
grant execute on function public.cost_analysis_gmail_expenses() to authenticated;
