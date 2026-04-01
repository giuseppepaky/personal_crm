'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface CardItemProps {
  card: {
    id: string
    subject: string
    contact_email?: string | null
    snippet?: string | null
    gmail_thread_id?: string | null
  }
}

export function CardItem({ card }: CardItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="cursor-grab active:cursor-grabbing shadow-sm"
      {...attributes}
      {...listeners}
    >
      <CardHeader className="p-3 pb-0">
        <div className="flex justify-between items-start">
          <div className="text-xs text-gray-500 truncate max-w-[70%]">{card.contact_email}</div>
          {card.gmail_thread_id && (
            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Gmail</span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-3 pt-2">
        <h4 className="font-medium text-sm line-clamp-2 mb-1">{card.subject}</h4>
        {card.snippet && (
          <p className="text-xs text-gray-600 line-clamp-2">{card.snippet}</p>
        )}
      </CardContent>
    </Card>
  )
}
