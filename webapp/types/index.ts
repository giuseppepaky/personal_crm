export interface User {
  id: string
  email?: string
}

export interface Pipeline {
  id: string
  user_id: string
  name: string
  created_at: string
}

export interface Stage {
  id: string
  pipeline_id: string
  name: string
  position: string
  color: string
  gmail_label_id?: string | null
}

export interface Card {
  id: string
  pipeline_id: string
  stage_id: string
  gmail_thread_id?: string | null
  subject: string
  snippet?: string
  contact_email?: string | null
  notes?: string
  position: string
  archived: boolean
  last_gmail_sync_at?: string | null
  created_at: string
  updated_at: string
}

export interface Automation {
  id: string
  pipeline_id: string
  name: string
  trigger: 'new_thread'
  filter_from?: string
  filter_subject?: string
  target_stage_id: string
  enabled: boolean
  created_at: string
}

export interface GmailThread {
  id: string
  subject: string
  snippet: string
  from: string
}

export interface PipelineWithRelations {
  pipeline: Pipeline
  stages: Stage[]
  cards: Card[]
}
