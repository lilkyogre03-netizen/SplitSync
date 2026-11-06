create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  weight_kg numeric(5,2) not null check (weight_kg >= 20 and weight_kg <= 400),
  logged_on date not null default ((now() at time zone 'Asia/Jakarta')::date),
  created_at timestamptz not null default now(),
  unique (user_id, logged_on)
);

alter table weight_logs enable row level security;
create policy "weight_own" on weight_logs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());