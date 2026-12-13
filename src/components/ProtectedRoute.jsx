import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

// Redirects to /login when not logged in. With managerOnly, employees are sent home.
// This is only navigation; the real protection is RLS in the database.
export default function ProtectedRoute({ children, managerOnly = false }) {
  const { user, profile, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading || (user && !profile && managerOnly)) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (managerOnly && !isManager) {
    return <Navigate to="/" replace />
  }
  return children
}
