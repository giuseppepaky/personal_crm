'use client'

import { useAuth } from '@/hooks/useAuth'
import { Board } from '@/components/Board'

export default function PipelinePage() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
      </div>
    )
  }

  if (!user) return null

  return <Board userId={user.id} />
}
