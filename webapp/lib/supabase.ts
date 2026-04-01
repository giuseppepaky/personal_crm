import { createClient } from '@supabase/supabase-js'
import { Pipeline, Stage, Card, Automation, GmailThread } from '@/types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ----- Pipelines -----
export async function getPipelineForUser(userId: string): Promise<Pipeline | null> {
  const { data, error } = await supabase
    .from('pipelines')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) return null
  return data
}

export async function createPipeline(userId: string, name?: string): Promise<Pipeline> {
  const { data, error } = await supabase
    .from('pipelines')
    .insert({ user_id: userId, name: name ?? 'My Pipeline' })
    .select()
    .single()

  if (error) throw error
  return data
}

// ----- Stages -----
export async function getStagesByPipeline(pipelineId: string): Promise<Stage[]> {
  const { data, error } = await supabase
    .from('stages')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('position', { ascending: true })

  if (error) return []
  return data
}

export async function createStage(pipelineId: string, name: string, color: string, gmailLabelId?: string): Promise<Stage> {
  // Use lexorank to compute position (last position + between)
  const stages = await getStagesByPipeline(pipelineId)
  const { between, initial } = await import('@/lib/lexorank')
  const position = stages.length === 0 ? initial() : between(stages[stages.length - 1].position, null)

  const { data, error } = await supabase
    .from('stages')
    .insert({ pipeline_id: pipelineId, name, position, color, gmail_label_id: gmailLabelId })
    .select()
    .single()

  if (error) throw error
  return data
}

// ----- Cards -----
export async function getCardsByPipeline(pipelineId: string): Promise<Card[]> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('position', { ascending: true })

  if (error) return []
  return data
}

export async function createCard(card: {
  pipeline_id: string
  stage_id: string
  gmail_thread_id?: string
  subject: string
  snippet?: string
  contact_email?: string
  notes?: string
  position: string
}): Promise<Card> {
  const { data, error } = await supabase
    .from('cards')
    .insert(card)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCard(cardId: string, updates: Partial<Card>): Promise<Card> {
  const { data, error } = await supabase
    .from('cards')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', cardId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCard(cardId: string): Promise<void> {
  const { error } = await supabase
    .from('cards')
    .delete()
    .eq('id', cardId)

  if (error) throw error
}

// ----- Automations -----
export async function getAutomations(pipelineId: string): Promise<Automation[]> {
  const { data, error } = await supabase
    .from('automations')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('created_at', { ascending: false })

  if (error) return []
  return data
}

export async function createAutomation(automation: {
  pipeline_id: string
  name: string
  trigger: 'new_thread'
  filter_from?: string
  filter_subject?: string
  target_stage_id: string
  enabled?: boolean
}): Promise<Automation> {
  const { data, error } = await supabase
    .from('automations')
    .insert({ ...automation, enabled: automation.enabled ?? true })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateAutomation(id: string, updates: Partial<Automation>): Promise<Automation> {
  const { data, error } = await supabase
    .from('automations')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteAutomation(id: string): Promise<void> {
  const { error } = await supabase
    .from('automations')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ----- Gmail Thread evaluation (reuse from extension) -----
export function matchesThread(automation: Automation, thread: GmailThread): boolean {
  if (automation.filter_from) {
    const domain = thread.from.split('@')[1]?.toLowerCase() ?? ''
    if (!domain.includes(automation.filter_from.toLowerCase())) return false
  }
  if (automation.filter_subject) {
    if (!thread.subject.toLowerCase().includes(automation.filter_subject.toLowerCase())) return false
  }
  return true
}

// Realtime subscription helper
export function subscribeToPipelineChanges(
  pipelineId: string,
  callbacks: {
    onCardChange: (card: Card) => void
    onStageChange: (stage: Stage) => void
  }
) {
  const channel = supabase.channel(`pipeline-${pipelineId}`)

  channel
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'cards', filter: `pipeline_id=eq.${pipelineId}` },
      (payload) => {
        if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
          callbacks.onCardChange(payload.new as Card)
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stages', filter: `pipeline_id=eq.${pipelineId}` },
      (payload) => {
        if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
          callbacks.onStageChange(payload.new as Stage)
        }
      }
    )
    .subscribe()

  return channel
}
