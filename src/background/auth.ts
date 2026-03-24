import { createClient, SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

let _supabase: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (!_supabase) {
    _supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: {
          getItem: async (key) => {
            const result = await chrome.storage.local.get(key)
            return result[key] ?? null
          },
          setItem: async (key, value) => {
            await chrome.storage.local.set({ [key]: value })
          },
          removeItem: async (key) => {
            await chrome.storage.local.remove(key)
          },
        },
        autoRefreshToken: true,
        persistSession: true,
      },
    })
  }
  return _supabase
}

/** Get Google access token via chrome.identity */
export function getGoogleToken(interactive: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(new Error('Failed to obtain Google token'))
        return
      }
      resolve(token)
    })
  })
}

/** Bootstrap Supabase session from Google token on first install */
export async function bootstrapSupabaseSession(): Promise<void> {
  const supabase = getSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (session) return // already authenticated

  const token = await getGoogleToken(true)
  const { error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token,
  })
  if (error) throw new Error(`Supabase auth failed: ${error.message}`)
}

/** Clear session from storage */
export async function clearSession(): Promise<void> {
  const supabase = getSupabaseClient()
  await supabase.auth.signOut()
  _supabase = null
}

/** Get a fresh Google access token (for Gmail API calls) */
export async function getFreshGoogleToken(): Promise<string> {
  try {
    return await getGoogleToken(false)
  } catch {
    // Force interactive re-auth
    return getGoogleToken(true)
  }
}
