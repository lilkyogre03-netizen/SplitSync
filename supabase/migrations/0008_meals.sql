create table meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  logged_on date not null default ((now() at time zone 'Asia/Jakarta')::date),
  logged_at timestamptz not null default now(),
  photo_path text,
  description text,
  est_calories int not null check (est_calories >= 0 and est_calories <= 10000),
  est_protein_g numeric(6,1) check (est_protein_g >= 0 and est_protein_g <= 500),
  est_carbs_g numeric(6,1) check (est_carbs_g >= 0 and est_carbs_g <= 1500),
  est_fat_g numeric(6,1) check (est_fat_g >= 0 and est_fat_g <= 1000),
  ai_confidence text check (ai_confidence in ('low', 'medium', 'high')),
  edited_by_user boolean not null default false
);
create index meal_logs_user_day on meal_logs (user_id, logged_on desc, logged_at desc);

alter table meal_logs enable row level security;
create policy "meals_own" on meal_logs for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table ai_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_scans_user_time on ai_scans (user_id, created_at desc);

alter table ai_scans enable row level security;
create policy "ai_scans_select_own" on ai_scans for select using (user_id = auth.uid());

-- Mengembalikan sisa scan hari ini, atau -1 jika batas harian sudah tercapai.
create function consume_scan() returns int
language plpgsql security definer set search_path = public as $$
declare
  v_limit constant int := 10;
  v_count int;
  v_start timestamptz;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  v_start := date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select count(*) into v_count from ai_scans where user_id = auth.uid() and created_at >= v_start;
  if v_count >= v_limit then
    return -1;
  end if;
  insert into ai_scans (user_id) values (auth.uid());
  return v_limit - v_count - 1;
end $$;

revoke all on function consume_scan() from public;
grant execute on function consume_scan() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meal-photos', 'meal-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "meal_photos_own" on storage.objects for all to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);