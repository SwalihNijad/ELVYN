import { useState, type FormEvent } from 'react'
import { Loader2, Sparkles, X } from 'lucide-react'
import { apiRequest } from '../api/client'
import type {
  GeneratedWorkflowDraft,
  WorkflowSummary,
} from '../types/workflow'

interface AiGeneratorModalProps {
  onClose: () => void
  onCreated: (workflow: WorkflowSummary) => void
}

export function AiGeneratorModal({
  onClose,
  onCreated,
}: AiGeneratorModalProps) {
  const [goal, setGoal] = useState('')
  const [draft, setDraft] = useState<GeneratedWorkflowDraft | null>(null)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (goal.trim().length < 10) {
      setError('Describe your goal in at least 10 characters.')
      return
    }

    setGenerating(true)
    try {
      const data = await apiRequest<{ draft: GeneratedWorkflowDraft }>(
        '/ai/generate-workflow',
        {
          method: 'POST',
          body: JSON.stringify({ goal: goal.trim() }),
        },
      )
      setDraft(data.draft)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate workflow.',
      )
    } finally {
      setGenerating(false)
    }
  }

  async function handleSaveDraft() {
    if (!draft) return
    setError(null)
    setSaving(true)
    try {
      const data = await apiRequest<{ workflow: WorkflowSummary }>('/workflows', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          category: draft.category,
          status: 'ACTIVE',
          steps: draft.steps,
        }),
      })
      onCreated(data.workflow)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save workflow.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-indigo-200 bg-white p-6 shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Generate Workflow with Gemini AI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-3">
            <label
              htmlFor="ai-goal"
              className="block text-sm font-medium text-slate-700"
            >
              What do you want to automate?
            </label>
            <textarea
              id="ai-goal"
              rows={3}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Example: Analyze incoming bug reports, classify severity, extract reproduction steps, and draft a developer summary."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {draft ? 'Regenerate Draft' : 'Generate Draft'}
                  </>
                )}
              </button>
            </div>
          </form>

          {draft && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="space-y-1">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {draft.category}
                </span>
                <h3 className="text-base font-semibold text-slate-900">
                  {draft.title}
                </h3>
                <p className="text-sm text-slate-600">{draft.description}</p>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {draft.steps.map((step, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <div className="text-sm font-medium text-slate-900">
                      {index + 1}. {step.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {step.instruction}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Workflow
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
