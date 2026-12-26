-- Only server-side imports write the aggregated report. No request bodies or user records.
create table cost_analysis.usage_reports (
  owner_id uuid not null references auth.users(id) on delete cascade,
  period date not null,
  report jsonb not null check(jsonb_typeof(report)='object' and report ? 'invoices' and report ? 'usage'),
  recorded_at timestamptz not null default now(),
  primary key(owner_id,period)
);
alter table cost_analysis.usage_reports enable row level security;
revoke all on cost_analysis.usage_reports from public,anon,authenticated;
grant select on cost_analysis.usage_reports to authenticated;
create policy read_workspace_reports on cost_analysis.usage_reports for select to authenticated
using (owner_id=(select cost_analysis.workspace_owner()));

create function public.cost_analysis_usage()
returns jsonb language sql stable security invoker set search_path='' as $$
 select report from cost_analysis.usage_reports order by period desc limit 1
$$;
revoke all on function public.cost_analysis_usage() from public,anon,service_role;
grant execute on function public.cost_analysis_usage() to authenticated;
