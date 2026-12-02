begin;

alter table public.tasks drop constraint if exists tasks_status_check;
alter table public.tasks add constraint tasks_status_check
  check (status in ('To Do', 'In Progress', 'Submitted/Done', 'Submission unknown'));

-- The optional history import is insert-only to protect existing user edits.
-- Caller privileges and the existing task RLS policies still apply.
create or replace function public.import_canvas_history(p_tasks jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  inserted integer;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_tasks is null or jsonb_typeof(p_tasks) <> 'array' or jsonb_array_length(p_tasks) > 2000 then
    raise exception 'Invalid Canvas history batch';
  end if;
  insert into public.tasks (user_id, id, name, due_at, due_date, category, status, urls, source)
  select owner_id, id, name, due_at, due_date, category, status, urls, 'Canvas'
  from jsonb_to_recordset(p_tasks) as t(id text, name text, due_at timestamptz, due_date date, category text, status text, urls text[])
  on conflict (user_id, id) do nothing;
  get diagnostics inserted = row_count;
  return inserted;
end;
$$;
revoke all on function public.import_canvas_history(jsonb) from public, anon;
grant execute on function public.import_canvas_history(jsonb) to authenticated;

commit;
