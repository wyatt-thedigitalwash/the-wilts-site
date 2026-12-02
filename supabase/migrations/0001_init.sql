-- The Wilts: save the date addresses and RSVPs.
--
-- Only the site's server reads and writes these tables, with the secret key.
-- Row level security is on with no policies, and the public roles have no
-- grants, so the publishable key (the one a browser could see) gets nothing.

create table if not exists public.save_the_date_addresses (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  street text not null,
  line2 text,
  city text not null,
  state text not null,
  zip text not null,
  note text,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists save_the_date_addresses_recent on public.save_the_date_addresses (created_at desc);
create index if not exists save_the_date_addresses_ip on public.save_the_date_addresses (ip_hash, created_at desc);

-- The guest list, one row per household (see the guest import).
create table if not exists public.rsvp_parties (
  token text primary key,
  name text not null,
  plus_one boolean not null default false,
  guests jsonb not null,
  updated_at timestamptz not null default now()
);

-- Every reply, append only: nothing is silently overwritten.
create table if not exists public.rsvp_replies (
  id uuid primary key default gen_random_uuid(),
  party_token text not null,
  payload jsonb not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists rsvp_replies_party on public.rsvp_replies (party_token, created_at desc);
create index if not exists rsvp_replies_ip on public.rsvp_replies (ip_hash, created_at desc);

-- Name searches, kept only to rate limit them.
create table if not exists public.rsvp_lookups (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists rsvp_lookups_ip on public.rsvp_lookups (ip_hash, created_at desc);

alter table public.save_the_date_addresses enable row level security;
alter table public.rsvp_parties enable row level security;
alter table public.rsvp_replies enable row level security;
alter table public.rsvp_lookups enable row level security;

revoke all on public.save_the_date_addresses, public.rsvp_parties, public.rsvp_replies, public.rsvp_lookups
  from anon, authenticated;
