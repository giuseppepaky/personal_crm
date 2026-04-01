'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { usePipeline } from '@/hooks/usePipeline'
import { supabase } from '@/lib/supabase'
import { createLabel, listLabels } from '@/lib/gmail'
import { Stage } from '@/types'

export default function SettingsPage() {
  const { user } = useAuth()
  const { pipeline, stages, refresh, loading: pipeLoading } = usePipeline(user?.id ?? '')
  const [editingStage, setEditingStage] = useState<Stage | null>(null)
  const [gmailLabels, setGmailLabels] = useState<{ id: string; name: string }[]>([])
  const [syncingLabels, setSyncingLabels] = useState(false)
  const [syncResult, setSyncResult] = useState<string | null>(null)

  // Fetch Gmail labels for selection
  const fetchLabels = async () => {
    try {
      const labels = await listLabels()
      setGmailLabels(labels)
    } catch (error) {
      console.error(error)
      alert('Impossibile caricare le etichette Gmail. Controlla i permessi.')
    }
  }

  // Ensure Gmail labels exist for all stages and bind them
  const handleSyncLabels = async () => {
    setSyncingLabels(true)
    setSyncResult(null)
    try {
      // Refresh labels
      const labels = await listLabels()
      const labelMap = new Map(labels.map(l => [l.name, l.id]))
      let updated = 0
      for (const stage of stages) {
        // If stage already has label, skip
        if (stage.gmail_label_id) continue
        const labelId = labelMap.get(stage.name)
        if (labelId) {
          // Bind existing label
          await supabase.from('stages').update({ gmail_label_id: labelId }).eq('id', stage.id)
          updated++
        } else {
          // Create new label
          const created = await createLabel(stage.name)
          await supabase.from('stages').update({ gmail_label_id: created.id }).eq('id', stage.id)
          updated++
        }
      }
      await refresh()
      setSyncResult(`Aggiornate ${updated} etichette.`)
    } catch (error) {
      console.error(error)
      setSyncResult('Errore durante la sincronizzazione.')
    } finally {
      setSyncingLabels(false)
    }
  }

  // Create default pipeline and stages if missing
  const createDefaultPipeline = async () => {
    let pipelineId: string
    if (!pipeline) {
      const { data: newPipeline } = await supabase
        .from('pipelines')
        .insert({ user_id: user!.id, name: 'My Pipeline' })
        .select()
        .single()
      pipelineId = newPipeline.id
    } else {
      pipelineId = pipeline.id
    }

    const defaultStages = [
      { name: 'Nuova Richiesta', color: '#6366f1' },
      { name: 'In Trattativa', color: '#f59e0b' },
      { name: 'Evento Confermato', color: '#06b6d4' },
      { name: 'Creato evento Dice', color: '#8b5cf6' },
      { name: 'Accordo Accettato/Acconto Ricevuto', color: '#10b981' },
    ]

    for (const [index, stage] of defaultStages.entries()) {
      await supabase.from('stages').insert({
        pipeline_id: pipelineId,
        name: stage.name,
        position: String.fromCharCode(97 + index), // a, b, c...
        color: stage.color,
      })
    }
    await refresh()
  }

  const updateStage = async (updates: Partial<Stage>) => {
    if (!editingStage) return
    await supabase.from('stages').update(updates).eq('id', editingStage.id)
    setEditingStage(null)
    await refresh()
  }

  // Load labels when opening edit modal
  useEffect(() => {
    if (editingStage) fetchLabels()
  }, [editingStage])

  if (pipeLoading) return <div>Caricamento...</div>
  if (!pipeline) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Impostazioni</h1>
        <Card className="p-4">
          <p className="mb-4">Nessuna pipeline configurata. Creare quella predefinita?</p>
          <Button onClick={createDefaultPipeline}>Crea Pipeline Predefinita</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Impostazioni</h1>

      <Card className="p-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold">Sincronizzazione Etichette Gmail</h2>
          <Button onClick={handleSyncLabels} disabled={syncingLabels}>
            {syncingLabels ? 'Sincronizzazione...' : 'Crea/Collega Etichette Gmail'}
          </Button>
        </div>
        {syncResult && <p className="text-sm text-gray-600">{syncResult}</p>}
        <p className="text-xs text-gray-500 mt-2">
          Questa operazione crea le etichette Gmail corrispondenti agli stage (se non esistono) e le associa.
        </p>
      </Card>

      <h2 className="text-xl font-semibold mb-4">Stages</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stages.map(stage => (
          <Card key={stage.id} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: stage.color }} />
              <div>
                <h3 className="font-medium">{stage.name}</h3>
                <p className="text-xs text-gray-500">
                  Label ID: {stage.gmail_label_id ?? 'Non impostato'}
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEditingStage(stage)}>
              Modifica
            </Button>
          </Card>
        ))}
      </div>

      {editingStage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Modifica Stage</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={editingStage.name}
                  onChange={e => setEditingStage({ ...editingStage, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="color">Colore</Label>
                <Input
                  id="color"
                  type="color"
                  value={editingStage.color}
                  onChange={e => setEditingStage({ ...editingStage, color: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="labelId">Gmail Label ID (opzionale)</Label>
                <Input
                  id="labelId"
                  value={editingStage.gmail_label_id ?? ''}
                  onChange={e => setEditingStage({ ...editingStage, gmail_label_id: e.target.value })}
                  placeholder="Lasciare vuoto per usare la sincronizzazione"
                />
                {gmailLabels.length > 0 && (
                  <select
                    className="mt-2 w-full border rounded px-2 py-1 text-sm"
                    onChange={e => setEditingStage({ ...editingStage, gmail_label_id: e.target.value })}
                    defaultValue=""
                  >
                    <option value="">Seleziona etichetta Gmail</option>
                    {gmailLabels.map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setEditingStage(null)}>Annulla</Button>
              <Button onClick={() => updateStage(editingStage)}>Salva</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
