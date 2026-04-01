'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/lib/supabase'

interface Automation {
  id: string
  name: string
  trigger: string
  filter_from?: string | null
  filter_subject?: string | null
  target_stage_id: string
  enabled: boolean
  stageName?: string
}

interface AutomationListProps {
  pipelineId: string
}

export function AutomationList({ pipelineId }: AutomationListProps) {
  const [automations, setAutomations] = useState<Automation[]>([])

  useEffect(() => {
    let cancelled = false
    const fetchData = async () => {
      if (!pipelineId) return
      const { data: autoData } = await supabase
        .from('automations')
        .select('*')
        .eq('pipeline_id', pipelineId)
        .order('created_at', { ascending: false })

      const { data: stagesData } = await supabase
        .from('stages')
        .select('id, name')

      if (cancelled) return

      const stageMap = new Map<string, string>()
      stagesData?.forEach(s => stageMap.set(s.id, s.name))

      const merged: Automation[] = (autoData || []).map(a => ({
        ...a,
        stageName: stageMap.get(a.target_stage_id) ?? undefined,
      }))

      setAutomations(merged)
    }

    fetchData()
    return () => { cancelled = true }
  }, [pipelineId])

  const toggle = async (id: string, enabled: boolean) => {
    await supabase.from('automations').update({ enabled }).eq('id', id)
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, enabled } : a))
  }

  const del = async (id: string) => {
    await supabase.from('automations').delete().eq('id', id)
    setAutomations(prev => prev.filter(a => a.id !== id))
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Automazioni Attive</h2>
      {automations.length === 0 && <p className="text-gray-500">Nessuna automazione configurata.</p>}
      <ul className="space-y-4">
        {automations.map(auto => (
          <li key={auto.id} className="border p-4 rounded-lg flex items-center justify-between bg-white">
            <div>
              <h3 className="font-medium">{auto.name}</h3>
              <p className="text-sm text-gray-600">
                Trigger: {auto.trigger}
                {auto.filter_from && ` • Mittente: @${auto.filter_from}`}
                {auto.filter_subject && ` • Oggetto contiene: "${auto.filter_subject}"`}
                {auto.stageName && ` • destinazione: ${auto.stageName}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={auto.enabled ? 'default' : 'secondary'}>
                {auto.enabled ? 'Attiva' : 'Disattiva'}
              </Badge>
              <Button size="sm" variant="outline" onClick={() => toggle(auto.id, !auto.enabled)}>
                {auto.enabled ? 'Disattiva' : 'Attiva'}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => del(auto.id)}>
                Elimina
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
