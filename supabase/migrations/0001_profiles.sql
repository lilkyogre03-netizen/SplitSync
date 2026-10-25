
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

revoke update on profiles from authenticated;
grant update (username, height_cm, start_weight_kg, target_weight_kg, target_date,
              daily_calorie_target, daily_protein_target_g) on profiles to authenticated;
