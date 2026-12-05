-- Postly backend schema.
-- Users are Firebase users: their id is the Firebase UID (text), read from the JWT `sub` claim.
-- auth.uid() is NOT used because Firebase UIDs are not UUIDs.

create extension if not exists pgcrypto;

create or replace function public.requesting_user_id()
returns text
language sql
stable
as $$ select nullif(auth.jwt() ->> 'sub', '') $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id text primary key,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('instagram', 'facebook', 'youtube', 'tiktok')),
  account_id text not null,
  account_name text not null,
  avatar_url text,
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  metadata jsonb not null default '{}'::jsonb,
  connected_at timestamptz not null default now(),
  unique (user_id, platform)
);

-- Encrypted provider tokens. RLS enabled with NO policies: only the service role can read.
create table public.platform_tokens (
  connection_id uuid primary key references public.connections (id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz,
  refresh_expires_at timestamptz,
  scopes text[],
  updated_at timestamptz not null default now()
);

create table public.oauth_states (
  state text primary key,
  user_id text not null references public.profiles (id) on delete cascade,
  platform text not null,
  code_verifier text,
  app_redirect text not null,
  expires_at timestamptz not null
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default public.requesting_user_id()
    references public.profiles (id) on delete cascade,
  type text not null check (type in ('image', 'short', 'video')),
  caption text not null,
  media_path text,
  media_mime text,
  media_size bigint,
  status text not null default 'draft'
    check (status in ('draft', 'publishing', 'published', 'partial', 'failed')),
  created_at timestamptz not null default now()
);

create table public.post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  connection_id uuid references public.connections (id) on delete set null,
  platform text not null check (platform in ('instagram', 'facebook', 'youtube', 'tiktok')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'published', 'failed')),
  external_id text,
  external_url text,
  provider_state jsonb not null default '{}'::jsonb,
  error text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, platform)
);

create index posts_user_created_idx on public.posts (user_id, created_at desc);
create index post_targets_post_idx on public.post_targets (post_id);
create index post_targets_status_idx on public.post_targets (status)
  where status in ('pending', 'processing', 'failed');
create index oauth_states_expires_idx on public.oauth_states (expires_at);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.connections enable row level security;
alter table public.platform_tokens enable row level security;
alter table public.oauth_states enable row level security;
alter table public.posts enable row level security;
alter table public.post_targets enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = public.requesting_user_id());

create policy "connections: read own" on public.connections
  for select to authenticated using (user_id = public.requesting_user_id());

create policy "posts: read own" on public.posts
  for select to authenticated using (user_id = public.requesting_user_id());

create policy "posts: insert own drafts" on public.posts
  for insert to authenticated
  with check (user_id = public.requesting_user_id() and status = 'draft');

create policy "posts: update own drafts" on public.posts
  for update to authenticated
  using (user_id = public.requesting_user_id() and status = 'draft')
  with check (user_id = public.requesting_user_id() and status = 'draft');

create policy "posts: delete own" on public.posts
  for delete to authenticated using (user_id = public.requesting_user_id());

create policy "post_targets: read own" on public.post_targets
  for select to authenticated using (
    exists (
      select 1 from public.posts p
      where p.id = post_targets.post_id and p.user_id = public.requesting_user_id()
    )
  );

-- platform_tokens and oauth_states intentionally have no policies.

-- ---------------------------------------------------------------------------
-- Storage: private bucket, users can only touch <their-uid>/...
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', false)
on conflict (id) do nothing;

create policy "post-media: read own" on storage.objects
  for select to authenticated using (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = public.requesting_user_id()
  );

create policy "post-media: upload own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = public.requesting_user_id()
  );

create policy "post-media: delete own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = public.requesting_user_id()
  );

-- ---------------------------------------------------------------------------
-- Realtime (History updates live)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.post_targets;
