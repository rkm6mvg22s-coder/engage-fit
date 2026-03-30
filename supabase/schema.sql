create extension if not exists "pgcrypto";

create table if not exists public.users_profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  height_cm numeric(5, 2) not null check (height_cm > 0),
  current_weight_kg numeric(5, 2) not null check (current_weight_kg > 0),
  target_weight_kg numeric(5, 2) not null check (target_weight_kg > 0),
  age integer check (age is null or age between 10 and 120),
  sex text check (
    sex is null or sex in ('male', 'female', 'other', 'prefer_not_to_say')
  ),
  activity_level text not null check (activity_level in ('low', 'medium', 'high')),
  gain_rate_goal numeric(4, 2) not null check (gain_rate_goal in (0.25, 0.50, 0.75)),
  calorie_target integer not null check (calorie_target > 0),
  protein_target integer not null check (protein_target > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  unit text not null,
  calories numeric(8, 2) not null check (calories >= 0),
  protein numeric(8, 2) not null default 0 check (protein >= 0),
  carbs numeric(8, 2) not null default 0 check (carbs >= 0),
  fat numeric(8, 2) not null default 0 check (fat >= 0),
  is_favorite boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.favorite_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_item_id uuid not null references public.food_items(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, food_item_id)
);

create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  custom_food_name text,
  amount numeric(8, 2) not null check (amount > 0),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at timestamptz not null,
  note text,
  unit_snapshot text,
  calories_snapshot numeric(8, 2) not null default 0,
  protein_snapshot numeric(8, 2) not null default 0,
  carbs_snapshot numeric(8, 2) not null default 0,
  fat_snapshot numeric(8, 2) not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weight_kg numeric(5, 2) not null check (weight_kg > 0),
  logged_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_food_items_user_id on public.food_items(user_id);
create index if not exists idx_food_items_name on public.food_items(lower(name));
create index if not exists idx_meal_logs_user_logged_at on public.meal_logs(user_id, logged_at desc);
create index if not exists idx_weight_logs_user_logged_at on public.weight_logs(user_id, logged_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_users_profile_updated_at on public.users_profile;

create trigger trg_users_profile_updated_at
before update on public.users_profile
for each row
execute function public.set_updated_at();

alter table public.users_profile enable row level security;
alter table public.food_items enable row level security;
alter table public.favorite_foods enable row level security;
alter table public.meal_logs enable row level security;
alter table public.weight_logs enable row level security;

drop policy if exists "users_profile_select_own" on public.users_profile;
create policy "users_profile_select_own"
on public.users_profile
for select
using (auth.uid() = user_id);

drop policy if exists "users_profile_insert_own" on public.users_profile;
create policy "users_profile_insert_own"
on public.users_profile
for insert
with check (auth.uid() = user_id);

drop policy if exists "users_profile_update_own" on public.users_profile;
create policy "users_profile_update_own"
on public.users_profile
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "users_profile_delete_own" on public.users_profile;
create policy "users_profile_delete_own"
on public.users_profile
for delete
using (auth.uid() = user_id);

drop policy if exists "food_items_select_builtin_or_own" on public.food_items;
create policy "food_items_select_builtin_or_own"
on public.food_items
for select
using (user_id is null or auth.uid() = user_id);

drop policy if exists "food_items_insert_own" on public.food_items;
create policy "food_items_insert_own"
on public.food_items
for insert
with check (auth.uid() = user_id);

drop policy if exists "food_items_update_own" on public.food_items;
create policy "food_items_update_own"
on public.food_items
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "food_items_delete_own" on public.food_items;
create policy "food_items_delete_own"
on public.food_items
for delete
using (auth.uid() = user_id);

drop policy if exists "favorite_foods_select_own" on public.favorite_foods;
create policy "favorite_foods_select_own"
on public.favorite_foods
for select
using (auth.uid() = user_id);

drop policy if exists "favorite_foods_insert_own" on public.favorite_foods;
create policy "favorite_foods_insert_own"
on public.favorite_foods
for insert
with check (auth.uid() = user_id);

drop policy if exists "favorite_foods_delete_own" on public.favorite_foods;
create policy "favorite_foods_delete_own"
on public.favorite_foods
for delete
using (auth.uid() = user_id);

drop policy if exists "meal_logs_select_own" on public.meal_logs;
create policy "meal_logs_select_own"
on public.meal_logs
for select
using (auth.uid() = user_id);

drop policy if exists "meal_logs_insert_own" on public.meal_logs;
create policy "meal_logs_insert_own"
on public.meal_logs
for insert
with check (auth.uid() = user_id);

drop policy if exists "meal_logs_update_own" on public.meal_logs;
create policy "meal_logs_update_own"
on public.meal_logs
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "meal_logs_delete_own" on public.meal_logs;
create policy "meal_logs_delete_own"
on public.meal_logs
for delete
using (auth.uid() = user_id);

drop policy if exists "weight_logs_select_own" on public.weight_logs;
create policy "weight_logs_select_own"
on public.weight_logs
for select
using (auth.uid() = user_id);

drop policy if exists "weight_logs_insert_own" on public.weight_logs;
create policy "weight_logs_insert_own"
on public.weight_logs
for insert
with check (auth.uid() = user_id);

drop policy if exists "weight_logs_update_own" on public.weight_logs;
create policy "weight_logs_update_own"
on public.weight_logs
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "weight_logs_delete_own" on public.weight_logs;
create policy "weight_logs_delete_own"
on public.weight_logs
for delete
using (auth.uid() = user_id);
