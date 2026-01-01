-- Enable RLS
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;

-- USERS (Profiles)
-- This table mirrors the auth.users table to store application-specific user data
create table public.users (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.users enable row level security;

create policy "Users can view their own profile" on public.users
  for select using (auth.uid() = id);

create policy "Users can insert their own profile" on public.users
  for insert with check (auth.uid() = id);

create policy "Users can update their own profile" on public.users
  for update using (auth.uid() = id);

-- HABITS
create table public.habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  title text not null,
  description text,
  reminder_time time without time zone, -- Store time of day for notification
  missed_streak int default 0, -- Track ignored reminders
  archived boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.habits enable row level security;

create policy "Users can view their own habits" on public.habits
  for select using (auth.uid() = user_id);

create policy "Users can insert their own habits" on public.habits
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own habits" on public.habits
  for update using (auth.uid() = user_id);

create policy "Users can delete their own habits" on public.habits
  for delete using (auth.uid() = user_id);

-- HABIT LOGS
-- Stores the history of habit completions
create table public.habit_logs (
  id uuid default gen_random_uuid() primary key,
  habit_id uuid references public.habits(id) on delete cascade not null,
  date date not null, -- Stores just the date part (YYYY-MM-DD)
  status text check (status in ('completed', 'skipped')) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(habit_id, date) -- One log per habit per day
);

alter table public.habit_logs enable row level security;

-- We need a policy that checks if the habit belongs to the user
-- Optimization: We can replicate user_id here or do a join in the policy.
-- Replicating user_id is often faster for RLS but requires maintenance.
-- Let's use the join approach for simplicity first.
create policy "Users can view their own habit logs" on public.habit_logs
  for select using (
    exists (
      select 1 from public.habits
      where public.habits.id = habit_logs.habit_id
      and public.habits.user_id = auth.uid()
    )
  );

create policy "Users can insert their own habit logs" on public.habit_logs
  for insert with check (
    exists (
      select 1 from public.habits
      where public.habits.id = habit_logs.habit_id
      and public.habits.user_id = auth.uid()
    )
  );

create policy "Users can update their own habit logs" on public.habit_logs
  for update using (
    exists (
      select 1 from public.habits
      where public.habits.id = habit_logs.habit_id
      and public.habits.user_id = auth.uid()
    )
  );

create policy "Users can delete their own habit logs" on public.habit_logs
  for delete using (
    exists (
      select 1 from public.habits
      where public.habits.id = habit_logs.habit_id
      and public.habits.user_id = auth.uid()
    )
  );

-- Function to handle new user creation automatically
-- This triggers when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, username)
  values (new.id, new.raw_user_meta_data->>'username');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
