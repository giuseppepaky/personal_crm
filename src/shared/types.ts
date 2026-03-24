export interface User {
  id: string
  email: string
  google_id: string
  created_at: string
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
  position: string   // LexoRank
  color: string
  gmail_label_id: string | null
}

export interface Card {
  id: string
  pipeline_id: string
  stage_id: string
  user_id: string
  gmail_thread_id: string | null
  gmail_thread_missing: boolean
  subject: string
  snippet: string
  contact_email: string | null
  position: string   // LexoRank
  created_at: string
  updated_at: string
}

export interface Automation {
  id: string
  pipeline_id: string
  trigger_type: 'new_thread' | 'stage_change'
  action_type: 'add_to_pipeline' | 'apply_label' | 'move_stage'
  config: AutomationConfig
  enabled: boolean
  created_at: string
}

export interface AutomationConfig {
  target_stage_id?: string
  filter_from_domain?: string
  filter_subject_contains?: string
  from_stage_id?: string
  to_stage_id?: string
  label_id?: string
  [key: string]: unknown   // extensible
}

export interface OutboxRecord {
  id: string
  user_id: string
  thread_id: string
  action: 'add_label' | 'remove_label'
  label_id: string
  status: 'pending' | 'done' | 'failed'
  attempts: number
  last_attempt: string | null
  created_at: string
}

export interface PipelineData {
  pipeline: Pipeline
  stages: Stage[]
  cards: Card[]
  seq: number
}

export interface GmailThread {
  id: string
  subject: string
  snippet: string
  from: string
}
