'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async () => {
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/pipeline`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
          // Request Gmail modify scope
          scope: 'https://www.googleapis.com/auth/gmail.modify',
        },
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    }
    // Non serve redirect manuale: Supabase reindirizza
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <div className="text-center">
          <h1 className="text-2xl font-bold">CRM Gmail</h1>
          <p className="mt-2 text-gray-600">Accedi con Google per gestire la tua pipeline</p>
        </div>

        {error && (
          <div className="p-3 bg-red-100 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <Button
          onClick={handleLogin}
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? 'Caricamento...' : 'Login con Google'}
        </Button>

        <p className="text-xs text-gray-500 text-center">
          Effettuando il login accetti i termini di servizio e concedi i permessi per Gmail.
        </p>
      </div>
    </div>
  )
}
