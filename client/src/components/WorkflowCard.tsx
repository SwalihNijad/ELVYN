import { Link } from 'react-router-dom'
import { ArrowRight, Layers, PlayCircle, Trash2 } from 'lucide-react'
import type { WorkflowSummary } from '../types/workflow'
import { StatusBadge } from './StatusBadge'

interface WorkflowCardProps {
  workflow: WorkflowSummary
  onDelete: (workflow: WorkflowSummary) => void
  deleting?: boolean
}

function WorkflowCard({
  workflow,
  onDelete,
  deleting = false,
}: WorkflowCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 gap-4 shadow-sm hover:border-slate-300 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              {workflow.category}
            </span>
            <h2 className="text-lg font-semibold text-slate-900 leading-snug">
              {workflow.title}
            </h2>
          </div>
          <StatusBadge status={workflow.status} />
        </div>

        <p className="text-sm text-slate-600 line-clamp-3">
          {workflow.description}
        </p>
      </div>

      <div className="space-y-3 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-slate-400" />
            {workflow.stepCount} {workflow.stepCount === 1 ? 'step' : 'steps'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PlayCircle className="h-3.5 w-3.5 text-slate-400" />
            {workflow.runCount} {workflow.runCount === 1 ? 'run' : 'runs'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link
            to={`/workflows/${workflow.id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Open & Run
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onDelete(workflow)}
            aria-label={`Delete ${workflow.title}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  )
}

export default WorkflowCard
