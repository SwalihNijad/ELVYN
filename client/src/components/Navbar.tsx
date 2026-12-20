import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Sparkles, Workflow } from 'lucide-react'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/auth'
import type { HealthStatus } from '../types/workflow'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [health, setHealth] = useState<HealthStatus | null>(null)

  useEffect(() => {
    let active = true
    apiRequest<HealthStatus>('/health')
      .then((data) => {
        if (active) setHealth(data)
      })
      .catch(() => {
        if (active) setHealth(null)
      })
    return () => {
      active = false
    }
  }, [])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600">
            <Workflow className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight text-slate-900">
              ELVYN
            </div>
            <div className="text-[11px] text-slate-500">
              IntentFlow Workspace
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {health && (
            <div className="hidden items-center gap-2 text-xs sm:flex">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                  health.database === 'connected'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700'
                }`}
                title="PostgreSQL connection status"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health.database === 'connected'
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                />
                DB: {health.database === 'connected' ? 'Connected' : 'Offline'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                  health.aiConfigured
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-100 text-slate-600'
                }`}
                title="Gemini API key configuration status"
              >
                <Sparkles className="h-3 w-3" />
                AI: {health.aiConfigured ? 'Ready' : 'Key missing'}
              </span>
            </div>
          )}

          {user && (
            <>
              <span className="hidden text-sm font-medium text-slate-700 md:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
