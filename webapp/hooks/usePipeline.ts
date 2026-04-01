'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Pipeline, Stage, Card } from '@/types'
import { between } from '@/lib/lexorank'
import { subscribeToPipelineChanges } from '@/lib/supabase'

export function usePipeline(userId: string) {
  const [pipeline, setPipeline] = useState<Pipeline | null>(null)
  const [stages, setStages] = useState<Stage[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)

  // Load pipeline, stages, cards
  useEffect(() => {
    if (!userId) return
    let mounted = true
    const load = async () => {
      setLoading(true)
      // Get pipeline
      const { data: pipe } = await supabase
        .from('pipelines')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (!mounted) return
      if (pipe) {
        setPipeline(pipe)
        const [stgRes, crdRes] = await Promise.all([
          supabase.from('stages').select('*').eq('pipeline_id', pipe.id).order('position', { ascending: true }),
          supabase.from('cards').select('*').eq('pipeline_id', pipe.id).order('position', { ascending: true }),
        ])
        setStages(stgRes.data || [])
        setCards(crdRes.data || [])
      }
      setLoading(false)
    }
    load()
    return () => { mounted = false }
  }, [userId])

  // Realtime subscription
  useEffect(() => {
    if (!pipeline?.id) return
    const channel = subscribeToPipelineChanges(pipeline.id, {
      onCardChange: (updated) => {
        setCards(prev => {
          const existing = prev.find(c => c.id === updated.id)
          if (existing) {
            return prev.map(c => c.id === updated.id ? updated : c).sort((a, b) => a.position.localeCompare(b.position))
          }
          return [...prev, updated].sort((a, b) => a.position.localeCompare(b.position))
        })
      },
      onStageChange: (updated) => {
        setStages(prev => prev.map(s => s.id === updated.id ? updated : s))
      },
    })
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [pipeline?.id])

  const moveCard = async (cardId: string, toStageId: string, position?: string) => {
    setCards(prev => {
      const card = prev.find(c => c.id === cardId)
      if (!card) return prev

      let newPos = position
      if (!newPos) {
        const targetCards = prev
          .filter(c => c.stage_id === toStageId && c.id !== cardId)
          .sort((a, b) => a.position.localeCompare(b.position))
        if (targetCards.length === 0) {
          newPos = 'n'
        } else {
          const last = targetCards[targetCards.length - 1]
          newPos = between(last.position, null)
        }
      }

      return prev.map(c => c.id === cardId ? { ...c, stage_id: toStageId, position: newPos } : c)
        .sort((a, b) => a.position.localeCompare(b.position))
    })

    const card = cards.find(c => c.id === cardId)
    const { error } = await supabase
      .from('cards')
      .update({
        stage_id: toStageId,
        position: position ?? card?.position ?? 'n',
        updated_at: new Date().toISOString(),
      })
      .eq('id', cardId)

    if (error) {
      // Rollback: reload from server
      if (pipeline?.id) {
        const { data } = await supabase.from('cards').select('*').eq('pipeline_id', pipeline.id).order('position', { ascending: true })
        if (data) setCards(data)
      }
      throw error
    }
  }

  const refresh = async () => {
    if (!pipeline?.id) return
    const { data } = await supabase.from('cards').select('*').eq('pipeline_id', pipeline.id).order('position', { ascending: true })
    if (data) setCards(data)
  }

  return { pipeline, stages, cards, loading, moveCard, refresh }
}
