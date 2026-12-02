-- Failed dashboard sign ins, kept only to slow down password guessing:
-- ten misses from one visitor in fifteen minutes and they wait.
create table if not exists public.dashboard_sign_in_failures (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists dashboard_sign_in_failures_ip on public.dashboard_sign_in_failures (ip_hash, created_at desc);
alter table public.dashboard_sign_in_failures enable row level security;
revoke all on public.dashboard_sign_in_failures from anon, authenticated;
