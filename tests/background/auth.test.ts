import { vi, describe, it, expect, beforeEach } from 'vitest'
import { getGoogleToken, bootstrapSupabaseSession, clearSession } from '../../src/background/auth'

describe('getGoogleToken', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns token from chrome.identity on success', async () => {
    vi.mocked(chrome.identity.getAuthToken).mockImplementation(
      (_opts, cb) => cb?.('mock-token')
    )
    const token = await getGoogleToken(false)
    expect(token).toBe('mock-token')
  })

  it('throws when chrome.identity returns no token', async () => {
    vi.mocked(chrome.identity.getAuthToken).mockImplementation(
      (_opts, cb) => cb?.(undefined)
    )
    await expect(getGoogleToken(false)).rejects.toThrow('Failed to obtain Google token')
  })
})
