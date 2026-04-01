'use client'

import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Stage, Card } from '@/types'
import { CardItem } from './CardItem'

interface StageColumnProps {
  stage: Stage
  cards: Card[]
}

export function StageColumn({ stage, cards }: StageColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
    data: { type: 'stage' },
  })

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-shrink-0 w-80 rounded-lg p-3 min-h-[500px] transition-colors
        ${isOver ? 'ring-2 ring-offset-2 ring-blue-400' : ''}
      `}
      style={{ backgroundColor: `${stage.color}20` }} // light tint
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-800">{stage.name}</h3>
        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">{cards.length}</span>
      </div>

      <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {cards.map((card) => (
            <CardItem key={card.id} card={card} />
          ))}
        </div>
      </SortableContext>
    </div>
  )
}
