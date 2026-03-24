import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('../../src/background/auth', () => ({
  getSupabaseClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'p1', name: 'My Pipeline' }, error: null }),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      upsert: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
    })),
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } } }) },
  })),
}))

import { getUserPipeline, createCard, moveCard } from '../../src/background/supabase'

describe('getUserPipeline', () => {
  it('returns pipeline data for the current user', async () => {
    const pipeline = await getUserPipeline()
    expect(pipeline).toBeDefined()
  })
})
