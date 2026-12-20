export type WorkflowStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED'
export type RunStatus = 'COMPLETED' | 'FAILED'

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface WorkflowStep {
  id: string
  order: number
  title: string
  instruction: string
  workflowId: string
  createdAt: string
  updatedAt: string
}

export interface WorkflowRun {
  id: string
  input: string
  output: string
  status: RunStatus
  errorMessage: string | null
  durationMs: number
  workflowId: string
  createdAt: string
}

export interface WorkflowSummary {
  id: string
  title: string
  description: string
  category: string
  status: WorkflowStatus
  stepCount: number
  runCount: number
  lastRun: {
    id: string
    status: RunStatus
    createdAt: string
  } | null
  createdAt: string
  updatedAt: string
}

export interface WorkflowDetail {
  id: string
  title: string
  description: string
  category: string
  status: WorkflowStatus
  steps: WorkflowStep[]
  runs: WorkflowRun[]
  createdAt: string
  updatedAt: string
}

export interface GeneratedWorkflowDraft {
  title: string
  description: string
  category: string
  steps: Array<{
    title: string
    instruction: string
  }>
}

export interface HealthStatus {
  status: string
  service: string
  database: 'connected' | 'unreachable' | 'not_configured'
  aiConfigured: boolean
  timestamp: string
}


export interface WorkflowDetail {
  id: string
  title: string
  description: string
  category: string
  status: WorkflowStatus
  steps: WorkflowStep[]
  runs: WorkflowRun[]
  createdAt: string
  updatedAt: string
}

export interface GeneratedWorkflowDraft {
  title: string
  description: string
  category: string
  steps: Array<{
    title: string
    instruction: string
  }>
}

export interface HealthStatus {
  status: string
  service: string
  database: 'connected' | 'unreachable' | 'not_configured'
  aiConfigured: boolean
  timestamp: string
}