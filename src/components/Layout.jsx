import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import { APP_NAME, GITHUB_URL } from '../config'

function navClass({ isActive }) {
  return `rounded-md px-3 py-1.5 text-sm font-medium ${
    isActive ? 'bg-teal-700 text-white' : 'text-slate-700 hover:bg-teal-50'
  }`
}

export default function Layout({ children }) {
  const { user, profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">💊</span>
            <span className="text-lg font-bold text-teal-700">{APP_NAME}</span>
          </div>
          {user && (
            <nav className="flex flex-wrap items-center gap-1">
              <NavLink to="/" end className={navClass}>My use cases</NavLink>
              {isManager && <NavLink to="/review" className={navClass}>Review</NavLink>}
              {isManager && <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>}
            </nav>
          )}
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-slate-600">
                {profile?.full_name || user.email}
                {isManager && (
                  <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
                    Manager
                  </span>
                )}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-md border px-3 py-1.5 font-medium hover:bg-slate-100"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="border-t bg-white py-4 text-center text-sm text-slate-500">
        {APP_NAME} · Academic project on AI in pharmacovigilance ·{' '}
        <a className="underline hover:text-teal-700" href={GITHUB_URL} target="_blank" rel="noreferrer">
          GitHub repository
        </a>
      </footer>
    </div>
  )
}
