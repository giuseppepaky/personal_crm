import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors, closestCorners } from '@dnd-kit/core'
import type { PipelineData } from '../../shared/types'
import { Stage } from './Stage'

interface PipelineProps {
  data: PipelineData
  onCardMove: (cardId: string, fromStageId: string, toStageId: string, newPosition: string) => void
  getPositionBetween: (cards: PipelineData['cards'], stageId: string, afterIndex: number | null) => string
}

export function Pipeline({ data, onCardMove, getPositionBetween }: PipelineProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const sortedStages = [...data.stages].sort((a, b) => a.position.localeCompare(b.position))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const cardId = String(active.id)
    const card = data.cards.find(c => c.id === cardId)
    if (!card) return

    // `over.id` is either a stage id or another card id
    const toStageId = data.stages.find(s => s.id === over.id)?.id
      ?? data.cards.find(c => c.id === over.id)?.stage_id

    if (!toStageId) return

    const stageCards = data.cards
      .filter(c => c.stage_id === toStageId && c.id !== cardId)
      .sort((a, b) => a.position.localeCompare(b.position))

    const overCardIndex = stageCards.findIndex(c => c.id === over.id)
    const newPosition = getPositionBetween(data.cards, toStageId, overCardIndex >= 0 ? overCardIndex : null)

    onCardMove(cardId, card.stage_id, toStageId, newPosition)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div className="flex gap-3 p-3 overflow-x-auto h-full">
        {sortedStages.map(stage => (
          <Stage
            key={stage.id}
            stage={stage}
            cards={data.cards.filter(c => c.stage_id === stage.id).sort((a, b) => a.position.localeCompare(b.position))}
          />
        ))}
      </div>
    </DndContext>
  )
}
