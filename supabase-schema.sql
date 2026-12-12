-- Optional schema for a future cloud-sync version.
-- Run only in the NEW Pulse Supabase project, not your LevelUp project.
-- This schema is provided as a starting point; the current app stores app data locally.
create table if not exists public.pulse_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  frequency text not null default 'يوميًا',
  done_date date,
  created_at timestamptz not null default now()
);
create table if not exists public.pulse_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'شخصي',
  body text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.pulse_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null,
  minutes integer not null check (minutes > 0 and minutes <= 600),
  created_at timestamptz not null default now()
);
create table if not exists public.pulse_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.pulse_habits enable row level security;
alter table public.pulse_notes enable row level security;
alter table public.pulse_activities enable row level security;
alter table public.pulse_notifications enable row level security;

create policy "Users manage their own habits" on public.pulse_habits
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own notes" on public.pulse_notes
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own activities" on public.pulse_activities
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own notifications" on public.pulse_notifications
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
