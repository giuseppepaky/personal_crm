import { Component, ReactNode } from 'react'
import { usePipeline } from './hooks/usePipeline'
import { Pipeline } from './components/Pipeline'
import { OfflineBanner } from './components/OfflineBanner'

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-4 text-center">
          <p className="text-red-600 font-medium mb-2">Something went wrong</p>
          <button
            className="text-sm text-indigo-600 underline"
            onClick={() => this.setState({ hasError: false })}
          >
            Reload panel
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function PanelContent() {
  const { pipelineData, loading, error, online, moveCard, getPositionBetween } = usePipeline()

  if (loading) {
    return <div className="flex items-center justify-center h-full text-sm text-gray-400">Loading pipeline…</div>
  }

  if (!pipelineData) {
    return <div className="flex items-center justify-center h-full text-sm text-gray-400">Sign in to Gmail to get started.</div>
  }

  return (
    <div className="flex flex-col h-full">
      <OfflineBanner online={online} error={error} />
      <Pipeline
        data={pipelineData}
        onCardMove={(cardId, fromStageId, toStageId, newPosition) =>
          moveCard({ cardId, fromStageId, toStageId, newPosition })
        }
        getPositionBetween={getPositionBetween}
      />
    </div>
  )
}

export function App() {
  return (
    <ErrorBoundary>
      <PanelContent />
    </ErrorBoundary>
  )
}
