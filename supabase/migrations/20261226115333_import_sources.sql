create function public.cost_analysis_import(batch jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  p jsonb;
  linked text;
  candidate text;
  suffix integer;
begin
  for p in select value from jsonb_array_elements(batch) loop
    if coalesce(p->>'source','') !~ '^(Todoist|Supabase):[a-zA-Z0-9_-]+$' then
      raise exception 'Invalid source';
    end if;
    select name into linked from cost_analysis.projects where source=p->>'source';
    if linked is null then
      candidate:=trim(p->>'name');
      suffix:=1;
      while exists(select from cost_analysis.projects where name=candidate) loop
        suffix:=suffix+1;
        candidate:=left(trim(p->>'name'),65)||' ('||suffix||')';
      end loop;
      insert into cost_analysis.projects(name,status,source)
        values(candidate,'Attivo',p->>'source') returning name into linked;
    end if;
    insert into cost_analysis.tasks(name, project, status,priority,deadline,source,notes)
      select t.name,linked,'Da fare',t.priority,t.deadline,t.source,t.notes
      from jsonb_to_recordset(p->'tasks') t(name text,priority text,deadline date,source text,notes text)
      where t.source ~ '^Todoist:[a-zA-Z0-9_-]+$'
      on conflict(owner_id,source) do nothing;
  end loop;
  return public.cost_analysis_workspace();
end $$;
revoke all on function public.cost_analysis_import(jsonb) from public,anon,service_role;
grant execute on function public.cost_analysis_import(jsonb) to authenticated;
