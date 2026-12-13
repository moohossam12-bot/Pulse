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


-- Subscription entitlement foundation (safe default: every new account starts on Standard).
-- Paid plan changes must be written by a trusted server/Edge Function after verified payment.
create table if not exists public.pulse_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_key text not null default 'standard' check (plan_key in ('standard','gold','premium','elite')),
  status text not null default 'active' check (status in ('active','past_due','cancelled','expired')),
  current_period_end timestamptz,
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.pulse_subscriptions enable row level security;
-- Users may read only their own entitlement. There are deliberately no client write policies.
drop policy if exists "Users read their own subscription" on public.pulse_subscriptions;
create policy "Users read their own subscription" on public.pulse_subscriptions
for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete on public.pulse_subscriptions from anon, authenticated;
grant select on public.pulse_subscriptions to authenticated;

create or replace function public.pulse_create_default_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.pulse_subscriptions (user_id, plan_key, status)
  values (new.id, 'standard', 'active')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists pulse_auth_user_default_subscription on auth.users;
create trigger pulse_auth_user_default_subscription
after insert on auth.users
for each row execute procedure public.pulse_create_default_subscription();

-- Paymob one-time checkout orders. Run this SQL in the Pulse Supabase project.
create table if not exists public.pulse_payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_key text not null check (plan_key in ('gold','premium','elite')),
  amount_piasters bigint not null check (amount_piasters > 0),
  currency text not null default 'EGP' check (currency = 'EGP'),
  paymob_order_id text unique not null,
  intention_id text,
  special_reference uuid unique not null,
  paymob_transaction_id text unique,
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.pulse_payment_orders enable row level security;
revoke all on public.pulse_payment_orders from anon, authenticated;
-- No client read/write policy: only trusted Edge Functions using service role may access payment orders.
