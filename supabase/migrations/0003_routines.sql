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