'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { supabase } from '@/lib/supabase'
import { Stage } from '@/types'

interface AutomationFormProps {
  pipelineId: string
  stages: Stage[]
  onCreated?: () => void
}

export function AutomationForm({ pipelineId, stages, onCreated }: AutomationFormProps) {
  const [name, setName] = useState('')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [targetStageId, setTargetStageId] = useState<string | null>(null)
  const [enabled, setEnabled] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetStageId) return
    setSubmitting(true)
    try {
      await supabase.from('automations').insert({
        pipeline_id: pipelineId,
        name,
        trigger: 'new_thread',
        filter_from: filterFrom || null,
        filter_subject: filterSubject || null,
        target_stage_id: targetStageId,
        enabled,
      })
      setName('')
      setFilterFrom('')
      setFilterSubject('')
      setTargetStageId('')
      setEnabled(true)
      onCreated?.()
    } catch (error) {
      console.error('Failed to create automation:', error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mb-8 p-4 border rounded-lg bg-white">
      <h2 className="text-lg font-semibold">Nuova Automazione</h2>
      <div>
        <Label htmlFor="name">Nome</Label>
        <Input
          id="name"
          value={name}
          onChange={e => setName(e.target.value)}
          required
          placeholder="es. Clienti grandi"
        />
      </div>
      <div>
        <Label htmlFor="filterFrom">Filtro mittente (dominio o email)</Label>
        <Input
          id="filterFrom"
          value={filterFrom}
          onChange={e => setFilterFrom(e.target.value)}
          placeholder="es. acme.com"
        />
      </div>
      <div>
        <Label htmlFor="filterSubject">Filtro oggetto (contiene)</Label>
        <Input
          id="filterSubject"
          value={filterSubject}
          onChange={e => setFilterSubject(e.target.value)}
          placeholder="es. fattura"
        />
      </div>
      <div>
        <Label htmlFor="targetStage">Stage di destinazione</Label>
        <Select value={targetStageId ?? ''} onValueChange={v => setTargetStageId(v)} required>
          <SelectTrigger id="targetStage">
            <SelectValue placeholder="Seleziona stage" />
          </SelectTrigger>
          <SelectContent>
            {stages.map(stage => (
              <SelectItem key={stage.id} value={stage.id}>{stage.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="enabled"
          checked={enabled}
          onCheckedChange={checked => setEnabled(checked as boolean)}
        />
        <Label htmlFor="enabled">Abilitata</Label>
      </div>
      <Button type="submit" disabled={submitting || !targetStageId}>
        {submitting ? 'Salvataggio...' : 'Crea Automazione'}
      </Button>
    </form>
  )
}
