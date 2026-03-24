import { vi, describe, it, expect } from 'vitest'

vi.mock('../../src/background/supabase', () => ({
  getPendingOutbox: vi.fn().mockResolvedValue([
    { id: 'o1', thread_id: 't1', action: 'add_label', label_id: 'L1', attempts: 0 }
  ]),
  updateOutboxRecord: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('../../src/background/gmail', () => ({
  applyLabel: vi.fn().mockResolvedValue(undefined),
  removeLabel: vi.fn().mockResolvedValue(undefined),
}))

import { runOutboxWorker } from '../../src/background/outbox'

describe('runOutboxWorker', () => {
  it('processes pending records and marks them done', async () => {
    const { updateOutboxRecord } = await import('../../src/background/supabase')
    await runOutboxWorker('mock-token')
    expect(updateOutboxRecord).toHaveBeenCalledWith('o1', expect.objectContaining({ status: 'done' }))
  })
})
