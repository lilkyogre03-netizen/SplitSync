alter table workout_sessions
  alter column session_date set default ((now() at time zone 'Asia/Jakarta')::date);

create function get_last_performance(p_exercise_id uuid, p_exclude_session uuid default null)
returns table (session_date date, set_number int, weight_kg numeric, reps int)
language sql stable as $$
  with last_session as (
    select s.id, s.session_date
    from workout_sessions s
    where s.user_id = auth.uid()
      and (p_exclude_session is null or s.id <> p_exclude_session)
      and exists (
        select 1 from workout_logs l
        where l.session_id = s.id and l.exercise_id = p_exercise_id
      )
    order by s.session_date desc, s.started_at desc
    limit 1
  )
  select ls.session_date, l.set_number, l.weight_kg, l.reps
  from last_session ls
  join workout_logs l on l.session_id = ls.id and l.exercise_id = p_exercise_id
  order by l.set_number;
$$;

create function get_exercise_progress(p_exercise_id uuid)
returns table (
  session_id uuid, session_date date,
  top_weight_kg numeric, best_e1rm numeric, total_volume numeric
)
language sql stable as $$
  select s.id,
         s.session_date,
         max(l.weight_kg),
         round(max(l.weight_kg * (1 + l.reps / 30.0)) filter (where l.reps <= 12), 1),
         sum(l.weight_kg * l.reps)
  from workout_logs l
  join workout_sessions s on s.id = l.session_id
  where l.user_id = auth.uid() and l.exercise_id = p_exercise_id
  group by s.id, s.session_date
  order by s.session_date, s.started_at;
$$;