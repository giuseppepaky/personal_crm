'use client'

import { useAuth } from '@/hooks/useAuth'
import { usePipeline } from '@/hooks/usePipeline'
import { AutomationForm } from '@/components/AutomationForm'
import { AutomationList } from '@/components/AutomationList'

export default function AutomationsPage() {
  const { user, loading: authLoading } = useAuth()
  const { pipeline, stages, loading: pipeLoading } = usePipeline(user?.id ?? '')

  if (authLoading || pipeLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
      </div>
    )
  }

  if (!user || !pipeline) return null

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Automazioni</h1>
      <AutomationForm pipelineId={pipeline.id} stages={stages} onCreated={() => window.location.reload()} />
      <AutomationList pipelineId={pipeline.id} />
    </div>
  )
}
