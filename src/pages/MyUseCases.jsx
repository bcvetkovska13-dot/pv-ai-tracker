import { useAuth } from '../lib/AuthContext'

// Placeholder – the list and form are built on feature/use-case-form.
export default function MyUseCases() {
  const { profile, user } = useAuth()
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">My use cases</h1>
      <p className="text-slate-600">Welcome, {profile?.full_name || user?.email}. Your use cases will appear here.</p>
    </div>
  )
}
