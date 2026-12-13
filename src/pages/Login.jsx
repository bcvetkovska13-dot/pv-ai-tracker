import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { DEMO_MANAGER } from '../config'

export default function Login() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from || '/', { replace: true })
  }

  function useDemoManager() {
    setEmail(DEMO_MANAGER.email)
    setPassword(DEMO_MANAGER.password)
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Log in</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track how AI can support a pharmacovigilance consultation corner.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-white p-6 shadow-sm">
        <label className="block">
          <span className="text-sm font-medium">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border px-3 py-2 focus:border-teal-600 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border px-3 py-2 focus:border-teal-600 focus:outline-none"
          />
        </label>
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-teal-700 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-center text-sm text-slate-600">
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-teal-700 underline">
            Sign up
          </Link>
        </p>
      </form>

      {DEMO_MANAGER.email && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">Demo manager account</p>
          <p className="mt-1">
            Email: <code className="rounded bg-white px-1">{DEMO_MANAGER.email}</code>
          </p>
          <p>
            Password: <code className="rounded bg-white px-1">{DEMO_MANAGER.password}</code>
          </p>
          <button onClick={useDemoManager} className="mt-2 text-amber-900 underline">
            Fill in demo manager
          </button>
        </div>
      )}
    </div>
  )
}
