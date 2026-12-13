import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

export const GITHUB_URL = 'https://github.com/bcvetkovska13-dot/pv-ai-tracker'

export default function App() {
  const [status, setStatus] = useState('Checking Supabase connection…')

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ error }) => setStatus(error ? `Supabase error: ${error.message}` : 'Supabase connected ✔'))
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <main className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <h1 className="text-3xl font-bold text-teal-700">PV-AI Tracker</h1>
        <p className="max-w-xl">
          AI use cases for a pharmacovigilance consultation corner — academic project.
        </p>
        <p className="text-sm text-slate-500">{status}</p>
      </main>
      <footer className="border-t bg-white py-3 text-center text-sm text-slate-500">
        <a className="underline hover:text-teal-700" href={GITHUB_URL} target="_blank" rel="noreferrer">
          GitHub repository
        </a>
      </footer>
    </div>
  )
}
