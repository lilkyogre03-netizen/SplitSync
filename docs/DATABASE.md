# Database SplitSync

## Relasi (ERD ringkas)

```
auth.users 1─1 profiles
profiles   1─N routines          1─N routine_exercises ─N─1 master_exercises
profiles   1─N workout_sessions  1─N workout_logs      ─N─1 master_exercises
profiles   1─N weight_logs
profiles   1─N meal_logs
```

Perbedaan dari rancangan awal (5 tabel): ditambah `routines`, `routine_exercises` (template split
yang bisa dipakai ulang) dan `meal_logs` (hasil analisis makanan). `workout_logs` memuat `user_id`
agar policy RLS sederhana dan cepat.

## Migration 0001 — profiles

```sql
create type app_role as enum ('user', 'admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  role app_role not null default 'user',
  height_cm numeric check (height_cm > 0),
  start_weight_kg numeric check (start_weight_kg > 0),
  target_weight_kg numeric check (target_weight_kg > 0),
  target_date date,
  daily_calorie_target int check (daily_calorie_target > 0),
  daily_protein_target_g int check (daily_protein_target_g > 0),
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

create function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table profiles enable row level security;
create policy "profiles_select_own" on profiles for select using (id = auth.uid());
create policy "profiles_update_own" on profiles for update using (id = auth.uid());

-- user tidak boleh mengubah role sendiri
revoke update on profiles from authenticated;
grant update (username, height_cm, start_weight_kg, target_weight_kg, target_date,
              daily_calorie_target, daily_protein_target_g) on profiles to authenticated;
```

## Migration 0002 — master_exercises

```sql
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
```

## Migration 0003 — routines

```sql
create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  created_at timestamptz not null default now()
);
create unique index routines_user_name_unique on routines (user_id, lower(btrim(name)));

create table routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references routines(id) on delete cascade,
  exercise_id uuid not null references master_exercises(id),
  position int not null check (position >= 0),
  target_sets int not null default 3 check (target_sets between 1 and 20),
  target_reps_min int not null default 6 check (target_reps_min between 1 and 100),
  target_reps_max int not null default 10 check (target_reps_max >= target_reps_min and target_reps_max <= 100)
);
create index routine_exercises_routine_pos on routine_exercises (routine_id, position);

alter table routines enable row level security;
alter table routine_exercises enable row level security;

create policy "routines_own" on routines for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "routine_exercises_own" on routine_exercises for all
  using (exists (select 1 from routines r where r.id = routine_id and r.user_id = auth.uid()))
  with check (exists (select 1 from routines r where r.id = routine_id and r.user_id = auth.uid()));

-- Simpan rutinitas + gerakannya dalam satu transaksi. Jalan sebagai pemanggil, jadi RLS tetap berlaku.
create function save_routine(p_routine_id uuid, p_name text, p_exercises jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_routine_id;
begin
  if v_id is null then
    insert into routines (user_id, name) values (auth.uid(), p_name) returning id into v_id;
  else
    update routines set name = p_name where id = v_id and user_id = auth.uid();
    if not found then
      raise exception 'routine not found';
    end if;
    delete from routine_exercises where routine_id = v_id;
  end if;

  insert into routine_exercises (routine_id, exercise_id, position, target_sets, target_reps_min, target_reps_max)
  select v_id,
         (e->>'exercise_id')::uuid,
         (ord - 1)::int,
         (e->>'target_sets')::int,
         (e->>'target_reps_min')::int,
         (e->>'target_reps_max')::int
  from jsonb_array_elements(p_exercises) with ordinality as t(e, ord);

  return v_id;
end $$;
```

## Migration 0004 — sesi dan log latihan

```sql
create table workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  routine_id uuid references routines(id) on delete set null,
  split_type text not null,                    -- "Push Day"
  session_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table workout_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references workout_sessions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  exercise_id uuid not null references master_exercises(id),
  set_number int not null check (set_number > 0),
  weight_kg numeric not null check (weight_kg >= 0),
  reps int not null check (reps > 0),
  rest_seconds int check (rest_seconds >= 0),
  created_at timestamptz not null default now()
);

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
```

## Migration 0005 — Progressive Overload (RPC)

Berjalan sebagai pemanggil (bukan `security definer`), jadi RLS tetap berlaku.

```sql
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
$$;
```

## Migration 0006 — weight_logs

```sql
create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  weight_kg numeric not null check (weight_kg > 0 and weight_kg < 500),
  logged_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, logged_on)
);

alter table weight_logs enable row level security;
create policy "weight_own" on weight_logs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

## Migration 0007 — meal_logs dan Storage

```sql
create table meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  logged_at timestamptz not null default now(),
  photo_path text,
  description text,
  est_calories int not null check (est_calories >= 0),
  est_protein_g numeric check (est_protein_g >= 0),
  est_carbs_g numeric check (est_carbs_g >= 0),
  est_fat_g numeric check (est_fat_g >= 0),
  ai_confidence text check (ai_confidence in ('low', 'medium', 'high')),
  edited_by_user boolean not null default false
);

create index meal_logs_user_time on meal_logs (user_id, logged_at desc);

alter table meal_logs enable row level security;
create policy "meals_own" on meal_logs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- bucket privat (buat lewat dashboard atau SQL), path: {user_id}/{file}
insert into storage.buckets (id, name, public) values ('meal-photos', 'meal-photos', false);

create policy "meal_photos_own" on storage.objects for all to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);
```

## Seed contoh (`supabase/seed.sql`)

```sql
insert into master_exercises (name, muscle_group, description) values
  ('Bench Press', 'chest', 'Barbell bench press datar'),
  ('Incline Dumbbell Press', 'chest', null),
  ('Overhead Press', 'shoulders', null),
  ('Lat Pulldown', 'back', null),
  ('Barbell Row', 'back', null),
  ('Squat', 'legs', null),
  ('Romanian Deadlift', 'legs', null),
  ('Leg Press', 'legs', null),
  ('Barbell Curl', 'biceps', null),
  ('Triceps Pushdown', 'triceps', null);
```

## Catatan
- Jadikan akun admin lewat SQL Editor: `update profiles set role = 'admin' where id = '<uuid-kamu>';`
- Setelah semua migration, uji RLS: login dengan dua akun berbeda dan pastikan data tidak saling terlihat.
- Satu file migration = satu perubahan. Jangan edit migration yang sudah dijalankan.