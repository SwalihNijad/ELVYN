import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock,
  Loader2,
  Play,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { apiRequest } from '../api/client'
import { Navbar } from '../components/Navbar'
import { RunStatusBadge, StatusBadge } from '../components/StatusBadge'
import type {
  WorkflowDetail,
  WorkflowRun,
  WorkflowStatus,
  WorkflowStep,
} from '../types/workflow'

export function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [workflow, setWorkflow] = useState<WorkflowDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  // Metadata edit state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('General')
  const [status, setStatus] = useState<WorkflowStatus>('DRAFT')
  const [savingMeta, setSavingMeta] = useState(false)

  // Add step state
  const [newStepTitle, setNewStepTitle] = useState('')
  const [newStepInstruction, setNewStepInstruction] = useState('')
  const [addingStep, setAddingStep] = useState(false)

  // Inline step edit state
  const [editingStepId, setEditingStepId] = useState<string | null>(null)
  const [editStepTitle, setEditStepTitle] = useState('')
  const [editStepInstruction, setEditStepInstruction] = useState('')

  // Run workflow state
  const [runInput, setRunInput] = useState('')
  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)

  const loadWorkflow = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setPageError(null)
    try {
      const data = await apiRequest<{ workflow: WorkflowDetail }>(
        `/workflows/${id}`,
      )
      setWorkflow(data.workflow)
      setTitle(data.workflow.title)
      setDescription(data.workflow.description)
      setCategory(data.workflow.category)
      setStatus(data.workflow.status)
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Failed to load workflow.',
      )
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    let active = true

    apiRequest<{ workflow: WorkflowDetail }>(`/workflows/${id}`)
      .then((data) => {
        if (!active) return
        setWorkflow(data.workflow)
        setTitle(data.workflow.title)
        setDescription(data.workflow.description)
        setCategory(data.workflow.category)
        setStatus(data.workflow.status)
      })
      .catch((err) => {
        if (!active) return
        setPageError(
          err instanceof Error ? err.message : 'Failed to load workflow.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  function flashMessage(message: string) {
    setActionMessage(message)
    window.setTimeout(() => setActionMessage(null), 3000)
  }

  async function handleSaveMeta(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setPageError(null)

    if (title.trim().length < 2 || description.trim().length < 5) {
      setPageError(
        'Title (min 2 chars) and description (min 5 chars) are required.',
      )
      return
    }

    setSavingMeta(true)
    try {
      const data = await apiRequest<{ workflow: WorkflowDetail }>(
        `/workflows/${id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            category: category.trim() || 'General',
            status,
          }),
        },
      )
      setWorkflow(data.workflow)
      flashMessage('Workflow updated.')
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not update workflow.',
      )
    } finally {
      setSavingMeta(false)
    }
  }

  async function handleDeleteWorkflow() {
    if (!id || !workflow) return
    if (!window.confirm(`Delete "${workflow.title}" permanently?`)) return

    try {
      await apiRequest(`/workflows/${id}`, { method: 'DELETE' })
      navigate('/')
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not delete workflow.',
      )
    }
  }

  async function handleAddStep(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setPageError(null)

    if (
      newStepTitle.trim().length < 2 ||
      newStepInstruction.trim().length < 5
    ) {
      setPageError(
        'Step title (min 2 chars) and instruction (min 5 chars) are required.',
      )
      return
    }

    setAddingStep(true)
    try {
      const data = await apiRequest<{ step: WorkflowStep }>(
        `/workflows/${id}/steps`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: newStepTitle.trim(),
            instruction: newStepInstruction.trim(),
          }),
        },
      )
      setWorkflow((prev) =>
        prev ? { ...prev, steps: [...prev.steps, data.step] } : prev,
      )
      setNewStepTitle('')
      setNewStepInstruction('')
      flashMessage('Step added.')
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not add step.')
    } finally {
      setAddingStep(false)
    }
  }

  function startEditStep(step: WorkflowStep) {
    setEditingStepId(step.id)
    setEditStepTitle(step.title)
    setEditStepInstruction(step.instruction)
  }

  async function handleSaveStep(stepId: string) {
    if (!id) return
    setPageError(null)

    if (
      editStepTitle.trim().length < 2 ||
      editStepInstruction.trim().length < 5
    ) {
      setPageError(
        'Step title (min 2 chars) and instruction (min 5 chars) are required.',
      )
      return
    }

    try {
      const data = await apiRequest<{ step: WorkflowStep }>(
        `/workflows/${id}/steps/${stepId}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            title: editStepTitle.trim(),
            instruction: editStepInstruction.trim(),
          }),
        },
      )
      setWorkflow((prev) =>
        prev
          ? {
              ...prev,
              steps: prev.steps.map((s) => (s.id === stepId ? data.step : s)),
            }
          : prev,
      )
      setEditingStepId(null)
      flashMessage('Step updated.')
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not update step.',
      )
    }
  }

  async function handleDeleteStep(stepId: string) {
    if (!id) return
    setPageError(null)
    try {
      const data = await apiRequest<{ steps: WorkflowStep[] }>(
        `/workflows/${id}/steps/${stepId}`,
        { method: 'DELETE' },
      )
      setWorkflow((prev) => (prev ? { ...prev, steps: data.steps } : prev))
      flashMessage('Step removed.')
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not delete step.',
      )
    }
  }

  async function handleMoveStep(index: number, direction: -1 | 1) {
    if (!id || !workflow) return
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= workflow.steps.length) return

    const reordered = [...workflow.steps]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(targetIndex, 0, moved)

    try {
      const data = await apiRequest<{ steps: WorkflowStep[] }>(
        `/workflows/${id}/steps/reorder`,
        {
          method: 'PUT',
          body: JSON.stringify({ stepIds: reordered.map((s) => s.id) }),
        },
      )
      setWorkflow((prev) => (prev ? { ...prev, steps: data.steps } : prev))
    } catch (err) {
      setPageError(
        err instanceof Error ? err.message : 'Could not reorder steps.',
      )
    }
  }

  async function handleRunWorkflow(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setRunError(null)

    if (runInput.trim().length < 3) {
      setRunError('Please enter at least 3 characters of input text.')
      return
    }

    setRunning(true)
    try {
      const data = await apiRequest<{ run: WorkflowRun }>(
        `/workflows/${id}/run`,
        {
          method: 'POST',
          body: JSON.stringify({ input: runInput.trim() }),
        },
      )
      setWorkflow((prev) =>
        prev ? { ...prev, runs: [data.run, ...prev.runs] } : prev,
      )
      setRunInput('')
      flashMessage('Workflow executed with Gemini AI.')
    } catch (err) {
      setRunError(
        err instanceof Error ? err.message : 'Workflow execution failed.',
      )
      void loadWorkflow()
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Workflows
          </Link>

          {workflow && (
            <button
              type="button"
              onClick={handleDeleteWorkflow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Workflow
            </button>
          )}
        </div>

        {actionMessage && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
            {actionMessage}
          </div>
        )}

        {pageError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {pageError}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading workflow...
          </div>
        ) : !workflow ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-slate-700">Workflow not found.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left column: details & steps */}
            <div className="space-y-6 lg:col-span-7">
              <form
                onSubmit={handleSaveMeta}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-lg font-semibold text-slate-900">
                    Workflow Settings
                  </h1>
                  <StatusBadge status={workflow.status} />
                </div>

                <div>
                  <label
                    htmlFor="detail-title"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Title
                  </label>
                  <input
                    id="detail-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="detail-desc"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Description
                  </label>
                  <textarea
                    id="detail-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="detail-category"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Category
                    </label>
                    <input
                      id="detail-category"
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="detail-status"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Status
                    </label>
                    <select
                      id="detail-status"
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as WorkflowStatus)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="ACTIVE">Active</option>
                      <option value="PAUSED">Paused</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingMeta}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {savingMeta ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Changes
                  </button>
                </div>
              </form>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Workflow Steps ({workflow.steps.length})
                </h2>

                {workflow.steps.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No steps yet. Add your first instruction step below so Gemini
                    knows exactly how to execute this workflow.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {workflow.steps.map((step, index) => (
                      <div
                        key={step.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2"
                      >
                        {editingStepId === step.id ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={editStepTitle}
                              onChange={(e) => setEditStepTitle(e.target.value)}
                              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              value={editStepInstruction}
                              onChange={(e) =>
                                setEditStepInstruction(e.target.value)
                              }
                              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingStepId(null)}
                                className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveStep(step.id)}
                                className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-3">
                              <div className="font-medium text-slate-900 text-sm">
                                <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                                  {step.order}
                                </span>
                                {step.title}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  onClick={() => handleMoveStep(index, -1)}
                                  aria-label="Move step up"
                                  className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={index === workflow.steps.length - 1}
                                  onClick={() => handleMoveStep(index, 1)}
                                  aria-label="Move step down"
                                  className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditStep(step)}
                                  className="rounded px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStep(step.id)}
                                  aria-label={`Delete step ${step.title}`}
                                  className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-slate-600 pl-7">
                              {step.instruction}
                            </p>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleAddStep}
                  className="space-y-2.5 pt-4 border-t border-slate-200"
                >
                  <h3 className="text-sm font-medium text-slate-700">
                    Add New Step
                  </h3>
                  <input
                    type="text"
                    value={newStepTitle}
                    onChange={(e) => setNewStepTitle(e.target.value)}
                    placeholder="Step title"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <textarea
                    rows={2}
                    value={newStepInstruction}
                    onChange={(e) => setNewStepInstruction(e.target.value)}
                    placeholder="Describe what AI should do in this step..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    type="submit"
                    disabled={addingStep}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
                  >
                    {addingStep ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Add Step
                  </button>
                </form>
              </section>
            </div>

            {/* Right column: run with AI + run history */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleRunWorkflow}
                className="rounded-xl border border-indigo-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Run Workflow with AI
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Provide input text and Gemini will execute each step in
                    order and save the result to PostgreSQL.
                  </p>
                </div>

                {runError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {runError}
                  </div>
                )}

                <textarea
                  rows={5}
                  value={runInput}
                  onChange={(e) => setRunInput(e.target.value)}
                  placeholder="Paste an email, ticket, meeting notes, or any text to process..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />

                <button
                  type="submit"
                  disabled={running}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Running with Gemini...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Run Workflow
                    </>
                  )}
                </button>
              </form>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Run History ({workflow.runs.length})
                </h2>

                {workflow.runs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No runs yet. Execute this workflow above to see AI output
                    here.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[34rem] overflow-y-auto pr-1">
                    {workflow.runs.map((run) => (
                      <div
                        key={run.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <RunStatusBadge status={run.status} />
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {(run.durationMs / 1000).toFixed(2)}s ·{' '}
                            {new Date(run.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Input
                          </div>
                          <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap">
                            {run.input}
                          </p>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            {run.status === 'FAILED' ? 'Error' : 'Output'}
                          </div>
                          <pre className="mt-1 whitespace-pre-wrap rounded-md bg-white p-2.5 text-xs text-slate-800 font-sans leading-relaxed border border-slate-200">
                            {run.status === 'FAILED'
                              ? run.errorMessage || 'Execution failed.'
                              : run.output}
                          </pre>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
