import { vi, describe, it, expect } from 'vitest'
import { fetchRecentThreads, applyLabel, removeLabel } from '../../src/background/gmail'

global.fetch = vi.fn()

describe('fetchRecentThreads', () => {
  it('calls Gmail threads.list API', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ threads: [{ id: 't1', snippet: 'hello' }] }),
    } as Response)
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 't1',
        snippet: 'hello',
        payload: { headers: [
          { name: 'Subject', value: 'Test' },
          { name: 'From', value: 'foo@bar.com' },
        ]},
      }),
    } as Response)

    const result = await fetchRecentThreads('token123', new Date(Date.now() - 60000))
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('t1')
  })
})

describe('applyLabel', () => {
  it('calls Gmail modify API', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true, json: async () => ({}) } as Response)
    await expect(applyLabel('token', 'thread1', 'Label_1')).resolves.not.toThrow()
  })
})
