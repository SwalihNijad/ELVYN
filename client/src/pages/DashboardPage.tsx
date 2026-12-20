import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, Search, Sparkles } from 'lucide-react'
import { apiRequest } from '../api/client'
import { AiGeneratorModal } from '../components/AiGeneratorModal'
import { Navbar } from '../components/Navbar'
import WorkflowCard from '../components/WorkflowCard'
import { WorkflowModal } from '../components/WorkflowModal'
import type { WorkflowStatus, WorkflowSummary } from '../types/workflow'

type StatusFilter = 'ALL' | WorkflowStatus

const filterTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PAUSED', label: 'Paused' },
]

export function DashboardPage() {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([])
  const [allCount, setAllCount] = useState<number>(0)
  const [activeCount, setActiveCount] = useState<number>(0)
  const [totalRuns, setTotalRuns] = useState<number>(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showAiModal, setShowAiModal] = useState(false)

  const fetchWorkflows = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (search.trim()) params.set('search', search.trim())
      const query = params.toString() ? `?${params.toString()}` : ''

      const [filteredData, allData] = await Promise.all([
        apiRequest<{ workflows: WorkflowSummary[] }>(`/workflows${query}`),
        statusFilter === 'ALL' && !search.trim()
          ? Promise.resolve(null)
          : apiRequest<{ workflows: WorkflowSummary[] }>('/workflows'),
      ])

      setWorkflows(filteredData.workflows)
      const summarySource = allData ? allData.workflows : filteredData.workflows
      setAllCount(summarySource.length)
      setActiveCount(
        summarySource.filter((item) => item.status === 'ACTIVE').length,
      )
      setTotalRuns(
        summarySource.reduce((acc, item) => acc + item.runCount, 0),
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load workflows.',
      )
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchWorkflows()
    }, 200)
    return () => window.clearTimeout(timer)
  }, [fetchWorkflows])

  async function handleDelete(workflow: WorkflowSummary) {
    const confirmed = window.confirm(
      `Delete "${workflow.title}" and all its steps and run history?`,
    )
    if (!confirmed) return

    setDeletingId(workflow.id)
    setError(null)
    try {
      await apiRequest(`/workflows/${workflow.id}`, { method: 'DELETE' })
      await fetchWorkflows()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete workflow.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Workflows
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Build, organize, and run AI-powered workflows powered by Gemini.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Generate with AI
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Workflow
            </button>
          </div>
        </div>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total Workflows</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{allCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Active Workflows</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Total AI Runs</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">
              {totalRuns}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  statusFilter === tab.value
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workflows..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading workflows...
          </div>
        ) : workflows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              {search.trim() || statusFilter !== 'ALL'
                ? 'No matching workflows found'
                : 'No workflows yet'}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {search.trim() || statusFilter !== 'ALL'
                ? 'Try changing your search query or switching the status filter.'
                : 'Create your first workflow manually or let Gemini generate one from a plain-English goal.'}
            </p>
            {!search.trim() && statusFilter === 'ALL' && (
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAiModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate with AI
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  New Workflow
                </button>
              </div>
            )}
          </div>
        ) : (
          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workflows.map((workflow) => (
              <WorkflowCard
                key={workflow.id}
                workflow={workflow}
                deleting={deletingId === workflow.id}
                onDelete={handleDelete}
              />
            ))}
          </section>
        )}
      </main>

      {showCreateModal && (
        <WorkflowModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false)
            void fetchWorkflows()
          }}
        />
      )}

      {showAiModal && (
        <AiGeneratorModal
          onClose={() => setShowAiModal(false)}
          onCreated={() => {
            setShowAiModal(false)
            void fetchWorkflows()
          }}
        />
      )}
    </div>
  )
}
