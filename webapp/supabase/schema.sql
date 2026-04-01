-- CRM Web App - Supabase Schema
-- Date: 2026-04-01

-- Enable RLS
alter table if exists pipelines enable row level security;
alter table if exists stages enable row level security;
alter table if exists cards enable row level security;
alter table if exists automations enable row level security;

-- pipelines
create table if not exists pipelines (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id),
  name        text not null default 'My Pipeline',
  created_at  timestamptz default now()
);

create policy pipelines_owner on pipelines
  for all using (auth.uid() = user_id);

-- stages
create table if not exists stages (
  id             uuid primary key default gen_random_uuid(),
  pipeline_id    uuid not null references pipelines(id) on delete cascade,
  name           text not null,
  position       text not null,           -- LexoRank fractional string
  color          text not null,
  gmail_label_id text
);

create policy stages_owner on stages
  for all using (pipeline_id in (select id from pipelines where user_id = auth.uid()));

-- cards
create table if not exists cards (
  id                uuid primary key default gen_random_uuid(),
  pipeline_id       uuid not null references pipelines(id) on delete cascade,
  stage_id          uuid not null references stages(id),
  gmail_thread_id   text,
  subject           text not null,
  snippet           text,
  contact_email     text,
  notes             text,
  position          text not null,
  archived          boolean default false,
  last_gmail_sync_at timestamptz,
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

create policy cards_owner on cards
  for all using (pipeline_id in (select id from pipelines where user_id = auth.uid()));

-- automations (typed columns, not JSONB)
create table if not exists automations (
  id              uuid primary key default gen_random_uuid(),
  pipeline_id     uuid not null references pipelines(id) on delete cascade,
  name            text not null,
  trigger         text not null,          -- 'new_thread'
  filter_from     text,                   -- domain or email pattern
  filter_subject  text,                   -- substring match
  target_stage_id uuid not null references stages(id),
  enabled         boolean default true,
  created_at      timestamptz default now()
);

create policy automations_owner on automations
  for all using (pipeline_id in (select id from pipelines where user_id = auth.uid()));

-- Realtime: enable replication for cards and stages
alter publication supabase_realtime add table cards;
alter publication supabase_realtime add table stages;

-- Indexes for performance
create index if not exists idx_cards_pipeline_stage on cards(pipeline_id, stage_id);
create index if not exists idx_stages_pipeline on stages(pipeline_id);
create index if not exists idx_automations_pipeline on automations(pipeline_id);
