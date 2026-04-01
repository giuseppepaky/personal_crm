# CRM Web App - Progress

_Updated: 2026-04-01_

## Completed Tasks (7)

1. ✅ Setup Next.js + shadcn/ui + Tailwind + dnd-kit
2. ✅ Database schema (Supabase) + RLS policies
3. ✅ TypeScript types + lexorank utility
4. ✅ Supabase client + `usePipeline` hook with realtime
5. ✅ Authentication: Google OAuth via Supabase + middleware
6. ✅ Gmail API wrapper (`lib/gmail.ts`)
7. ✅ Dashboard layout: Sidebar, protected layout

## Current State

- Next.js app in `/webapp` with App Router
- Supabase schema ready to deploy
- Authentication flow: login → pipeline
- Realtime subscriptions set up for cards/stages
- Gmail API ready for label sync and thread fetch
- UI scaffolding in place

## Next Tasks

8. Kanban components (Board, StageColumn, CardItem, CardDetail)
9. Automations page (CRUD + evaluation)
10. Settings page (stage management, Gmail label binding)
11. Gmail Push Notifications (watch + webhook)
12. Testing + bugfix
13. Deploy

## Blockers

- Need to create `app/pipeline/page.tsx` and Kanban components
- Settings page needs to integrate Gmail label listing
- Webhook endpoint for Push Notifications
