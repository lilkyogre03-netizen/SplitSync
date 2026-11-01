create table workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  routine_id uuid references routines(id) on delete set null,
  split_type text not null check (length(btrim(split_type)) > 0),
  session_date date not null default current_date,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table workout_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  exercise_id uuid not null references master_exercises(id),
  set_number int not null check (set_number > 0),
  weight_kg numeric not null check (weight_kg >= 0 and weight_kg <= 1000),
  reps int not null check (reps > 0 and reps <= 100),
  rest_seconds int check (rest_seconds >= 0 and rest_seconds <= 3600),
  created_at timestamptz not null default now()
);

create unique index workout_logs_set_unique on workout_logs (session_id, exercise_id, set_number);
create index workout_sessions_user_date on workout_sessions (user_id, session_date desc);
create index workout_logs_user_exercise on workout_logs (user_id, exercise_id, created_at desc);

alter table workout_sessions enable row level security;
alter table workout_logs enable row level security;

create policy "sessions_own" on workout_sessions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "logs_own" on workout_logs for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from workout_sessions s where s.id = session_id and s.user_id = auth.uid())
  );