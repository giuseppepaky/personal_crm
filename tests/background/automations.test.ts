import { vi, describe, it, expect } from 'vitest'

vi.mock('../../src/background/supabase', () => ({
  getActiveAutomations: vi.fn().mockResolvedValue([
    {
      id: 'a1', trigger_type: 'new_thread', action_type: 'add_to_pipeline',
      config: { target_stage_id: 's1', filter_from_domain: 'acme.com' }, enabled: true
    }
  ]),
  createCard: vi.fn().mockResolvedValue({ id: 'c1' }),
  writeOutbox: vi.fn().mockResolvedValue(undefined),
}))

import { evaluateNewThread } from '../../src/background/automations'

describe('evaluateNewThread', () => {
  it('creates a card when thread matches automation filter', async () => {
    const { createCard } = await import('../../src/background/supabase')
    const thread = { id: 't1', subject: 'Hello', snippet: '...', from: 'user@acme.com' }
    await evaluateNewThread('pipeline1', 'user1', thread)
    expect(createCard).toHaveBeenCalledWith(expect.objectContaining({ stage_id: 's1' }))
  })

  it('does not create a card when thread does not match filter', async () => {
    const { createCard } = await import('../../src/background/supabase')
    vi.mocked(createCard).mockClear()
    const thread = { id: 't2', subject: 'Hello', snippet: '...', from: 'user@other.com' }
    await evaluateNewThread('pipeline1', 'user1', thread)
    expect(createCard).not.toHaveBeenCalled()
  })
})
