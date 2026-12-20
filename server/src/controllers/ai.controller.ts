import type { Response } from 'express'
import { RunStatus } from '@prisma/client'
import {
  AppError,
  executeWorkflowWithGemini,
  generateWorkflowFromGoal,
} from '../lib/gemini.js'
import { prisma } from '../lib/prisma.js'
import type { AuthRequest } from '../middleware/auth.js'
import {
  generateWorkflowSchema,
  runWorkflowSchema,
} from '../validators/ai.validator.js'

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

export async function generateWorkflow(req: AuthRequest, res: Response) {
  const { goal } = generateWorkflowSchema.parse(req.body)
  const draft = await generateWorkflowFromGoal(goal)
  res.json({ draft })
}

export async function runWorkflow(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const workflowId = getParam(req.params.id)
  const { input } = runWorkflowSchema.parse(req.body)

  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    include: {
      steps: { orderBy: { order: 'asc' } },
    },
  })

  if (!workflow) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  const startedAt = Date.now()

  try {
    const output = await executeWorkflowWithGemini({
      title: workflow.title,
      description: workflow.description,
      steps: workflow.steps,
      input,
    })

    const durationMs = Date.now() - startedAt
    const run = await prisma.workflowRun.create({
      data: {
        workflowId,
        input,
        output,
        status: RunStatus.COMPLETED,
        durationMs,
      },
    })

    res.status(201).json({ run })
  } catch (error) {
    const durationMs = Date.now() - startedAt
    const statusCode = error instanceof AppError ? error.statusCode : 502
    const message =
      error instanceof Error ? error.message : 'Workflow execution failed.'

    const run = await prisma.workflowRun.create({
      data: {
        workflowId,
        input,
        output: '',
        status: RunStatus.FAILED,
        errorMessage: message,
        durationMs,
      },
    })

    res.status(statusCode).json({ error: message, run })
  }
}
