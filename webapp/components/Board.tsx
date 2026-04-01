'use client'

import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { usePipeline } from '@/hooks/usePipeline'
import { StageColumn } from './StageColumn'
import { between } from '@/lib/lexorank'

export function Board({ userId }: { userId: string }) {
  const { pipeline, stages, cards, loading, moveCard } = usePipeline(userId)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return

    const activeId = active.id as string
    const overId = over.id as string
    if (activeId === overId) return

    const card = cards.find(c => c.id === activeId)
    if (!card) return

    // Determine target stage
    let toStageId: string
    let targetCards: typeof cards

    if (over.data.current?.type === 'stage') {
      toStageId = overId
      targetCards = cards.filter(c => c.stage_id === toStageId)
    } else {
      // dragging onto another card
      const overCard = cards.find(c => c.id === overId)
      if (!overCard) return
      toStageId = overCard.stage_id
      targetCards = cards.filter(c => c.stage_id === toStageId)
    }

    // Build sorted list of target stage cards, excluding active
    const sorted = [...targetCards]
      .filter(c => c.id !== activeId)
      .sort((a, b) => a.position.localeCompare(b.position))

    // Determine insert index
    let insertIndex: number
    if (over.data.current?.type === 'stage') {
      // Dropped on stage area → append at end
      insertIndex = sorted.length
    } else {
      // Dropped on a card → insert before that card
      const overCard = sorted.find(c => c.id === overId)
      if (!overCard) return
      insertIndex = sorted.findIndex(c => c.id === overId)
    }

    // Insert active into sorted array at computed index
    sorted.splice(insertIndex, 0, card)

    // Compute new position for active based on neighbors
    const prev = insertIndex > 0 ? sorted[insertIndex - 1] : null
    const next = insertIndex < sorted.length - 1 ? sorted[insertIndex + 1] : null
    const newPos = between(prev?.position ?? null, next?.position ?? null)

    // Apply movement
    await moveCard(activeId, toStageId, newPos)
  }

  if (loading) return <div className="p-8">Caricamento pipeline...</div>
  if (!pipeline) return <div className="p-8">Nessuna pipeline configurata.</div>

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 p-4 overflow-x-auto h-full">
        {stages.map((stage) => (
          <StageColumn
            key={stage.id}
            stage={stage}
            cards={cards.filter(c => c.stage_id === stage.id)}
          />
        ))}
      </div>
    </DndContext>
  )
}
