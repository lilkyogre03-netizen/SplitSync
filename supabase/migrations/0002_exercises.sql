create table master_exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  description text,
  muscle_group text not null check (muscle_group in (
    'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
    'quads', 'hamstrings', 'glutes', 'calves', 'core'
  )),
  created_at timestamptz not null default now()
);

create unique index master_exercises_name_unique on master_exercises (lower(btrim(name)));

alter table master_exercises enable row level security;
create policy "exercises_read_all" on master_exercises for select to authenticated using (true);
create policy "exercises_admin_write" on master_exercises for all to authenticated
  using (is_admin()) with check (is_admin());