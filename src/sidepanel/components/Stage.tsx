import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Stage as StageType, Card as CardType } from '../../shared/types'
import { Card } from './Card'

interface StageProps {
  stage: StageType
  cards: CardType[]
  onDeleteCard?: (id: string) => void
}

export function Stage({ stage, cards, onDeleteCard }: StageProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id })

  return (
    <div className={`flex flex-col w-48 shrink-0 rounded-lg bg-gray-50 border ${isOver ? 'border-indigo-400' : 'border-gray-200'}`}>
      <div className="flex items-center px-3 py-2 border-b border-gray-200">
        <span className="w-2 h-2 rounded-full mr-2" style={{ background: stage.color }} />
        <span className="font-medium text-sm truncate">{stage.name}</span>
        <span className="ml-auto text-xs text-gray-400">{cards.length}</span>
      </div>
      <div ref={setNodeRef} className="flex-1 p-2 min-h-16">
        <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map(card => (
            <Card key={card.id} card={card} onDelete={onDeleteCard} />
          ))}
        </SortableContext>
      </div>
    </div>
  )
}
