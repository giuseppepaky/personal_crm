import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Card as CardType } from '../../shared/types'

interface CardProps {
  card: CardType
  onDelete?: (id: string) => void
}

export function Card({ card, onDelete }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="bg-white rounded border border-gray-200 p-2 mb-2 cursor-grab shadow-sm text-sm"
    >
      {card.gmail_thread_missing && (
        <span className="inline-block text-xs bg-red-100 text-red-600 rounded px-1 mb-1">thread deleted</span>
      )}
      <div className="font-medium truncate">{card.subject || '(no subject)'}</div>
      <div className="text-gray-500 truncate text-xs">{card.contact_email}</div>
      {onDelete && (
        <button
          className="text-xs text-gray-400 hover:text-red-500 mt-1"
          onClick={(e) => { e.stopPropagation(); onDelete(card.id) }}
        >
          Remove
        </button>
      )}
    </div>
  )
}
