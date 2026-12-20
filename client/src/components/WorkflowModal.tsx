import { useState, type FormEvent } from 'react'
import { Loader2, Plus, Trash2, X } from 'lucide-react'
import { apiRequest } from '../api/client'
import type { WorkflowStatus, WorkflowSummary } from '../types/workflow'

interface WorkflowModalProps {
  onClose: () => void
  onCreated: (workflow: WorkflowSummary) => void
}

interface StepDraft {
  title: string
  instruction: string
}

export function WorkflowModal({ onClose, onCreated }: WorkflowModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('General')
  const [status, setStatus] = useState<WorkflowStatus>('DRAFT')
  const [steps, setSteps] = useState<StepDraft[]>([
    { title: '', instruction: '' },
  ])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function updateStep(index: number, field: keyof StepDraft, value: string) {
    setSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, [field]: value } : step)),
    )
  }

  function addStepRow() {
    setSteps((prev) => [...prev, { title: '', instruction: '' }])
  }

  function removeStepRow(index: number) {
    setSteps((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (title.trim().length < 2) {
      setError('Title must be at least 2 characters.')
      return
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.')
      return
    }

    const nonEmptySteps = steps.filter(
      (s) => s.title.trim() || s.instruction.trim(),
    )
    for (let i = 0; i < nonEmptySteps.length; i += 1) {
      if (nonEmptySteps[i].title.trim().length < 2) {
        setError(`Step ${i + 1}: title must be at least 2 characters.`)
        return
      }
      if (nonEmptySteps[i].instruction.trim().length < 5) {
        setError(`Step ${i + 1}: instruction must be at least 5 characters.`)
        return
      }
    }

    setSubmitting(true)
    try {
      const data = await apiRequest<{ workflow: WorkflowSummary }>('/workflows', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category: category.trim() || 'General',
          status,
          steps: nonEmptySteps.map((s) => ({
            title: s.title.trim(),
            instruction: s.instruction.trim(),
          })),
        }),
      })
      onCreated(data.workflow)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not create workflow.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Create New Workflow
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="wf-title"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Title
            </label>
            <input
              id="wf-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Customer Support Triage"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="wf-desc"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Description
            </label>
            <textarea
              id="wf-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this workflow accomplishes..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wf-category"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Category
              </label>
              <input
                id="wf-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Sales, Support, Operations..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="wf-status"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Initial Status
              </label>
              <select
                id="wf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as WorkflowStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Steps (optional)
              </span>
              <button
                type="button"
                onClick={addStepRow}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add step
              </button>
            </div>

            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {steps.map((step, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      Step {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeStepRow(index)}
                      aria-label={`Remove step ${index + 1}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => updateStep(index, 'title', e.target.value)}
                    placeholder="Step title (e.g., Summarize ticket)"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={step.instruction}
                    onChange={(e) =>
                      updateStep(index, 'instruction', e.target.value)
                    }
                    placeholder="Instruction for AI to execute in this step..."
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Workflow
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
