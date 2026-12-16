-- Phase 4: persistent error + performance tracking.
-- lib/monitoring.ts previously stored these in plain JS arrays, wiped on every
-- restart/deploy. These tables give trackError/trackPerformance somewhere durable
-- to write to, without changing their call signature at any existing call site.
--
-- Applied directly via execute_sql (apply_migration's Management API call failed
-- with a transient network error); kept here so it's tracked in the repo like
-- every other db/sql/*.sql file.

create table if not exists public.error_logs (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null,
  method text not null,
  error text not null,
  stack text,
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_error_logs_created_at on public.error_logs (created_at desc);
create index if not exists idx_error_logs_endpoint on public.error_logs (endpoint);

create table if not exists public.performance_metrics (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null,
  method text not null,
  duration_ms integer not null,
  status_code integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_performance_metrics_created_at on public.performance_metrics (created_at desc);
create index if not exists idx_performance_metrics_endpoint on public.performance_metrics (endpoint);

alter table public.error_logs enable row level security;
alter table public.performance_metrics enable row level security;

-- Server-only writes/reads via service_role (supabaseAdmin bypasses RLS already);
-- no anon/authenticated policies are added so these stay inaccessible from the client.
