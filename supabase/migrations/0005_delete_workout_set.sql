-- Hapus satu baris workout_logs dan urutkan ulang set_number (1..n) secara atomik
-- tanpa melanggar unique index (session_id, exercise_id, set_number).
create or replace function delete_workout_set(p_log_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session_id uuid;
  v_exercise_id uuid;
  v_deleted_set_number int;
  r record;
begin
  delete from workout_logs
  where id = p_log_id
    and user_id = auth.uid()
  returning session_id, exercise_id, set_number
  into v_session_id, v_exercise_id, v_deleted_set_number;

  if not found then
    raise exception 'set not found';
  end if;

  for r in (
    select id, set_number
    from workout_logs
    where session_id = v_session_id
      and exercise_id = v_exercise_id
      and set_number > v_deleted_set_number
    order by set_number asc
  ) loop
    update workout_logs
    set set_number = r.set_number - 1
    where id = r.id;
  end loop;
end;
$$;

