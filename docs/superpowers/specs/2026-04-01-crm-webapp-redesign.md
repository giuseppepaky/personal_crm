# CRM Gmail Web App — Redesign Spec
_Date: 2026-04-01_
_Supersedes: 2026-03-24-crm-gmail-extension-design.md_

## Overview

Web application that replaces the Chrome extension with a standalone Next.js Kanban board. Users manage email threads as cards organized in pipeline stages, with Gmail label sync and automations. Multi-device via Supabase Realtime.

## Motivation

The Chrome extension architecture introduced unnecessary complexity: four isolated contexts (background SW, content script, side panel, shared), a custom message bus via `chrome.runtime`, an outbox pattern for async Gmail writes, and two separate auth flows. By moving to a standard web app, all of this collapses into a single client that talks directly to Supabase and Gmail API.

The `@googleworkspace/cli` (`gws`) tool provides development-time access to Gmail for testing and debugging without the browser.

## Scope (MVP)

- Standalone web app with Kanban pipeline UI
- Google OAuth login (single auth flow via Supabase)
- Gmail label sync: moving a card applies/removes labels directly from the browser
- Gmail Push Notifications for automatic thread insertion (replaces polling)
- Supabase Realtime for multi-device sync
- Single pipeline per user

Out of scope: contacts management, email tracking, snippets, mail merge, multi-pipeline UI, mobile-native app.

## Architecture

```
┌─────────────────────────────────────┐
│            Vercel / Host            │
│                                     │
│  Next.js App (App Router)           │
│  ├── /app                           │
│  │   ├── login/                     │
│  │   ├── (dashboard)/               │
│  │   │   ├── pipeline/     ← Kanban │
│  │   │   ├── automations/           │
│  │   │   └── settings/              │
│  │   └── api/                       │
│  │       └── gmail/webhook/  ← Push │
│  └── /lib                           │
│      ├── supabase.ts                │
│      ├── gmail.ts                   │
│      └── lexorank.ts                │
└──────────┬──────────────────────────┘
           │
     ┌─────┴─────┐        ┌──────────┐
     │  Supabase  │        │ Gmail API│
     │  - Auth    │        │ (client) │
     │  - Postgres│        └──────────┘
     │  - Realtime│
     │  - Edge Fn │←── Gmail Push (Pub/Sub)
     └───────────┘
```

### Data flow

1. User logs in with Google via Supabase Auth. The session includes a Google access token (`provider_token`) used for Gmail API calls.
2. The Kanban board loads pipeline data from Supabase and subscribes to Realtime changes.
3. Drag-and-drop moves update Supabase optimistically and apply/remove Gmail labels client-side.
4. New threads arrive via Gmail Push Notifications → Pub/Sub → webhook → Edge Function → card created in Supabase → Realtime pushes to all connected clients.

### What was removed (vs. Chrome extension)

| Removed | Reason |
|---|---|
| Background Service Worker | No longer needed — logic lives in the web app and Edge Functions |
| Content Script | No Gmail DOM injection — standalone app |
| `chrome.runtime` message bus | Direct function calls and Supabase Realtime replace it |
| `gmail_sync_outbox` table | Labels applied synchronously from client — no outbox needed |
| `chrome.identity` auth flow | Single Supabase OAuth flow replaces two separate flows |
| `chrome.alarms` polling | Gmail Push Notifications replace 2-min polling |
| Sequence number protocol | Supabase Realtime replaces manual seq guards |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| UI Components | shadcn/ui + Radix + Tailwind CSS |
| Drag & Drop | dnd-kit |
| Auth | Supabase Auth (Google OAuth) |
| Database | Supabase (PostgreSQL) |
| Realtime | Supabase Realtime |
| Gmail API | Client-side with Google access token |
| Gmail triggers | Push Notifications (Pub/Sub → Edge Function) |
| Deploy | Vercel |

## Data Model

```sql
-- Uses Supabase auth.users — no custom users table needed

CREATE TABLE pipelines (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id),
  name        text NOT NULL DEFAULT 'My Pipeline',
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE stages (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id    uuid NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
  name           text NOT NULL,
  position       text NOT NULL,           -- LexoRank fractional string
  color          text NOT NULL,
  gmail_label_id text                     -- Gmail label linked to this stage
);

CREATE TABLE cards (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id       uuid NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
  stage_id          uuid NOT NULL REFERENCES stages(id),
  gmail_thread_id   text,                 -- link to Gmail thread
  subject           text NOT NULL,
  snippet           text,
  contact_email     text,
  notes             text,                 -- free-form notes
  position          text NOT NULL,        -- LexoRank fractional string
  archived          boolean DEFAULT false, -- soft delete
  last_gmail_sync_at timestamptz,         -- last metadata refresh from Gmail
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

CREATE TABLE automations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id     uuid NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
  name            text NOT NULL,
  trigger         text NOT NULL,          -- 'new_thread'
  filter_from     text,                   -- domain or email pattern
  filter_subject  text,                   -- substring match
  target_stage_id uuid NOT NULL REFERENCES stages(id),
  enabled         boolean DEFAULT true,
  created_at      timestamptz DEFAULT now()
);
```

### Changes from previous model

- Removed `users` table — using `auth.users` directly
- Removed `user_id` from `cards` — derived from pipeline ownership
- Removed `gmail_sync_outbox` — labels applied synchronously from client
- Removed `gmail_thread_missing` flag — checked on demand
- Removed JSONB `config` from automations — replaced with typed columns
- Added `notes`, `archived`, `last_gmail_sync_at` to cards

### Row Level Security

```sql
-- pipelines: user sees only their own
CREATE POLICY pipelines_owner ON pipelines
  FOR ALL USING (auth.uid() = user_id);

-- stages: user sees stages of their pipelines
CREATE POLICY stages_owner ON stages
  FOR ALL USING (pipeline_id IN (SELECT id FROM pipelines WHERE user_id = auth.uid()));

-- cards: user sees cards of their pipelines
CREATE POLICY cards_owner ON cards
  FOR ALL USING (pipeline_id IN (SELECT id FROM pipelines WHERE user_id = auth.uid()));

-- automations: user sees automations of their pipelines
CREATE POLICY automations_owner ON automations
  FOR ALL USING (pipeline_id IN (SELECT id FROM pipelines WHERE user_id = auth.uid()));
```

### Realtime subscriptions

Enable Realtime on `cards` and `stages` tables. The Kanban board subscribes to:

```ts
supabase.channel('pipeline-changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'cards', filter: `pipeline_id=eq.${pipelineId}` }, handleCardChange)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'stages', filter: `pipeline_id=eq.${pipelineId}` }, handleStageChange)
  .subscribe()
```

## Pages and UI

```
/app
├── layout.tsx                    ← SupabaseProvider + AuthGuard
├── login/page.tsx                ← Google OAuth login
└── (dashboard)/layout.tsx        ← Sidebar + header
    ├── pipeline/page.tsx         ← Kanban board
    ├── automations/page.tsx      ← Automation CRUD
    └── settings/page.tsx         ← Stages, label sync, profile
```

### Kanban Board

- `<Board>` — dnd-kit `DndContext` container
- `<StageColumn>` — one per stage, droppable zone
- `<CardItem>` — draggable card showing subject, contact, snippet preview
- `<CardDetail>` — drawer/dialog: full subject, snippet, editable notes, "Open in Gmail" link, archive button

### Optimistic updates

On drag end:
1. Update local state immediately (move card to new stage/position)
2. Call Supabase `update` + Gmail label modify in parallel
3. On error: rollback local state, show toast

No ACK/NACK protocol — simple try/catch with optimistic rollback.

### Responsive

- Desktop: columns side by side (classic Kanban)
- Mobile: horizontal scroll or list view

## Auth Flow

```
User clicks "Login with Google"
  → supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'https://www.googleapis.com/auth/gmail.modify',
        redirectTo: '/pipeline'
      }
    })
  → Google OAuth consent (requests Gmail permissions)
  → Redirect to /pipeline with active session
    - session.user (Supabase user)
    - session.provider_token (Google access token)
    - session.provider_refresh_token
```

Single auth flow replaces the previous dual `chrome.identity` + `signInWithIdToken` approach.

AuthGuard: Next.js middleware protects `(dashboard)/*` routes. No session → redirect to `/login`.

Token refresh: handled automatically by Supabase SDK. The Google `provider_token` refreshes with the session.

## Gmail Integration

### Client-side operations

| Operation | When | How |
|---|---|---|
| Fetch thread metadata | User adds thread manually | `GET /gmail/v1/users/me/threads/{id}` |
| Apply/remove label | User drags card between stages | `POST /gmail/v1/users/me/threads/{id}/modify` |
| List labels | Settings page / initial sync | `GET /gmail/v1/users/me/labels` |

### Gmail Push Notifications

```
Gmail inbox change
  → Google Pub/Sub topic
    → HTTPS POST to /api/gmail/webhook
      → Supabase Edge Function
        → Evaluate automations
          → Create card if filter matches
            → Realtime pushes to Kanban
```

Setup (one-time from Settings):
1. User clicks "Enable auto-import"
2. App calls `gmail.users.watch()` to subscribe to inbox changes
3. Google sends push notifications to the webhook endpoint

The watch expires every 7 days. A Vercel Cron job (or Supabase pg_cron) renews it automatically.

### LexoRank

Reused from existing codebase (`src/shared/lexorank.ts`). O(1) card/stage reordering. Rebalance when string exceeds 50 characters.

## Deploy and Infrastructure

| Component | Service | Cost |
|---|---|---|
| Web app | Vercel (free tier) | $0 |
| Database + Auth + Realtime | Supabase (free tier) | $0 |
| Gmail Push | Google Pub/Sub | free under 10GB/month |
| Webhook endpoint | Next.js API route (Vercel) | included |
| Watch renewal | Vercel Cron | included in free tier |
| Custom domain (optional) | any registrar | ~$10/year |

**Total MVP cost: $0** (or $10/year with custom domain)

## Default Pipeline Stages

Carried over from existing project (Cantelmo event management):

| Stage | Color | Gmail Label |
|---|---|---|
| Nuova Richiesta | #6366f1 (indigo) | CANTELMO/Nuova Richiesta |
| In Trattativa | #f59e0b (amber) | CANTELMO/in Trattativa |
| Evento Confermato | #06b6d4 (cyan) | CANTELMO/Evento Confermato |
| Creato evento Dice | #8b5cf6 (violet) | CANTELMO/Creato evento Dice |
| Accordo Accettato/Acconto Ricevuto | #10b981 (emerald) | CANTELMO/Accordo Accettato/Acconto Ricevuto |

## Future Considerations (post-MVP)

These are explicitly out of scope but the architecture supports them:

- **`contacts` table** — aggregate contacts from threads for a contacts view
- **`activity_log` table** — track card movements for analytics
- **Multi-pipeline** — `pipelines` table already supports multiple pipelines per user
- **Team sharing** — add `pipeline_members` table with role-based access
