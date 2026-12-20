import type { RunStatus, WorkflowStatus } from '../types/workflow'

const workflowStyles: Record<WorkflowStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-300',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAUSED: 'bg-amber-50 text-amber-700 border-amber-200',
}

const runStyles: Record<RunStatus, string> = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
}

export function StatusBadge({ status }: { status: WorkflowStatus }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase()
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border ${workflowStyles[status]}`}
    >
      {label}
    </span>
  )
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase()
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border ${runStyles[status]}`}
    >
      {label}
    </span>
  )
}
