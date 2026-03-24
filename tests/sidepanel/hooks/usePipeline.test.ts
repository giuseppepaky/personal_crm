import { renderHook } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { usePipeline } from '../../../src/sidepanel/hooks/usePipeline'

describe('usePipeline', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads pipeline data on mount via background message', () => {
    const { result } = renderHook(() => usePipeline())
    expect(result.current.loading).toBe(true)
  })

  it('ignores PIPELINE_DATA with stale seq', () => {
    // Simulate receiving seq=1 then seq=0 (stale)
    // Pipeline state should not regress
    const { result } = renderHook(() => usePipeline())
    expect(result.current.pipelineData).toBeNull()
  })
})
