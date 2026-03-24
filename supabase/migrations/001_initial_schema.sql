-- supabase/migrations/001_initial_schema.sql

create extension if not exists "pgcrypto";

-- Users (mirrored from Supabase auth.users)
create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  google_id text unique not null,
  created_at timestamptz not null default now()
);
alter table public.users enable row level security;
create policy "users: own row" on public.users
  for all using (auth.uid() = id);

-- Pipelines
create table public.pipelines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null default 'My Pipeline',
  created_at timestamptz not null default now()
);
alter table public.pipelines enable row level security;
create policy "pipelines: own" on public.pipelines
  for all using (auth.uid() = user_id);

-- Stages
create table public.stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  name text not null,
  position text not null,
  color text not null default '#6366f1',
  gmail_label_id text
);
alter table public.stages enable row level security;
create policy "stages: own pipeline" on public.stages
  for all using (
    exists (
      select 1 from public.pipelines p
      where p.id = pipeline_id and p.user_id = auth.uid()
    )
  );

-- Cards
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  stage_id uuid not null references public.stages(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  gmail_thread_id text,
  gmail_thread_missing boolean not null default false,
  subject text not null default '',
  snippet text not null default '',
  contact_email text,
  position text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cards enable row level security;
create policy "cards: own" on public.cards
  for all using (auth.uid() = user_id);
create index cards_stage_id_idx on public.cards(stage_id);
create index cards_gmail_thread_id_idx on public.cards(gmail_thread_id);

-- Automations
create table public.automations (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  trigger_type text not null check (trigger_type in ('new_thread', 'stage_change')),
  action_type text not null check (action_type in ('add_to_pipeline', 'apply_label', 'move_stage')),
  config jsonb not null default '{}',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.automations enable row level security;
create policy "automations: own pipeline" on public.automations
  for all using (
    exists (
      select 1 from public.pipelines p
      where p.id = pipeline_id and p.user_id = auth.uid()
    )
  );

-- Gmail sync outbox
create table public.gmail_sync_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  thread_id text not null,
  action text not null check (action in ('add_label', 'remove_label')),
  label_id text not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  attempts int not null default 0,
  last_attempt timestamptz,
  created_at timestamptz not null default now()
);
alter table public.gmail_sync_outbox enable row level security;
create policy "outbox: own" on public.gmail_sync_outbox
  for all using (auth.uid() = user_id);
create index outbox_status_idx on public.gmail_sync_outbox(status) where status = 'pending';
