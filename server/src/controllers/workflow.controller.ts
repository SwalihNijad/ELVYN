import type { Response } from 'express'
import { Prisma, WorkflowStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import type { AuthRequest } from '../middleware/auth.js'
import {
  createWorkflowSchema,
  reorderStepsSchema,
  stepInputSchema,
  updateWorkflowSchema,
  workflowStatusSchema,
} from '../validators/workflow.validator.js'

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

export async function listWorkflows(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const rawStatus = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : ''
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''

  const where: Prisma.WorkflowWhereInput = { userId }

  if (rawStatus && rawStatus !== 'ALL') {
    const parsedStatus = workflowStatusSchema.safeParse(rawStatus)
    if (parsedStatus.success) {
      where.status = parsedStatus.data as WorkflowStatus
    }
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
    ]
  }

  const workflows = await prisma.workflow.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: {
        select: { steps: true, runs: true },
      },
      runs: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          status: true,
          createdAt: true,
        },
      },
    },
  })

  res.json({
    workflows: workflows.map((workflow) => ({
      id: workflow.id,
      title: workflow.title,
      description: workflow.description,
      category: workflow.category,
      status: workflow.status,
      stepCount: workflow._count.steps,
      runCount: workflow._count.runs,
      lastRun: workflow.runs[0] ?? null,
      createdAt: workflow.createdAt,
      updatedAt: workflow.updatedAt,
    })),
  })
}

export async function getWorkflow(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const id = getParam(req.params.id)

  const workflow = await prisma.workflow.findFirst({
    where: { id, userId },
    include: {
      steps: { orderBy: { order: 'asc' } },
      runs: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  })

  if (!workflow) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  res.json({ workflow })
}

export async function createWorkflow(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const data = createWorkflowSchema.parse(req.body)

  const workflow = await prisma.workflow.create({
    data: {
      title: data.title,
      description: data.description,
      category: data.category,
      status: data.status as WorkflowStatus,
      userId,
      steps: {
        create: data.steps.map((step, index) => ({
          order: index + 1,
          title: step.title,
          instruction: step.instruction,
        })),
      },
    },
    include: {
      steps: { orderBy: { order: 'asc' } },
      _count: { select: { steps: true, runs: true } },
    },
  })

  res.status(201).json({
    workflow: {
      ...workflow,
      stepCount: workflow._count.steps,
      runCount: workflow._count.runs,
      lastRun: null,
    },
  })
}

export async function updateWorkflow(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const id = getParam(req.params.id)
  const data = updateWorkflowSchema.parse(req.body)

  const existing = await prisma.workflow.findFirst({
    where: { id, userId },
    select: { id: true },
  })

  if (!existing) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  const workflow = await prisma.workflow.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.category !== undefined ? { category: data.category } : {}),
      ...(data.status !== undefined
        ? { status: data.status as WorkflowStatus }
        : {}),
    },
    include: {
      steps: { orderBy: { order: 'asc' } },
      runs: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  })

  res.json({ workflow })
}

export async function deleteWorkflow(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const id = getParam(req.params.id)

  const existing = await prisma.workflow.findFirst({
    where: { id, userId },
    select: { id: true },
  })

  if (!existing) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  await prisma.workflow.delete({ where: { id } })
  res.json({ message: 'Workflow deleted successfully.' })
}

export async function addStep(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const workflowId = getParam(req.params.id)
  const data = stepInputSchema.parse(req.body)

  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: {
      id: true,
      _count: { select: { steps: true } },
    },
  })

  if (!workflow) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  const step = await prisma.workflowStep.create({
    data: {
      workflowId,
      order: workflow._count.steps + 1,
      title: data.title,
      instruction: data.instruction,
    },
  })

  await prisma.workflow.update({
    where: { id: workflowId },
    data: { updatedAt: new Date() },
  })

  res.status(201).json({ step })
}

export async function updateStep(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const workflowId = getParam(req.params.id)
  const stepId = getParam(req.params.stepId)
  const data = stepInputSchema.parse(req.body)

  const step = await prisma.workflowStep.findFirst({
    where: {
      id: stepId,
      workflowId,
      workflow: { userId },
    },
    select: { id: true },
  })

  if (!step) {
    res.status(404).json({ error: 'Workflow step not found.' })
    return
  }

  const updated = await prisma.workflowStep.update({
    where: { id: stepId },
    data: {
      title: data.title,
      instruction: data.instruction,
    },
  })

  res.json({ step: updated })
}

export async function deleteStep(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const workflowId = getParam(req.params.id)
  const stepId = getParam(req.params.stepId)

  const existing = await prisma.workflowStep.findFirst({
    where: {
      id: stepId,
      workflowId,
      workflow: { userId },
    },
    select: { id: true },
  })

  if (!existing) {
    res.status(404).json({ error: 'Workflow step not found.' })
    return
  }

  await prisma.$transaction(async (tx) => {
    await tx.workflowStep.delete({ where: { id: stepId } })
    const remaining = await tx.workflowStep.findMany({
      where: { workflowId },
      orderBy: { order: 'asc' },
      select: { id: true },
    })

    for (let i = 0; i < remaining.length; i += 1) {
      await tx.workflowStep.update({
        where: { id: remaining[i].id },
        data: { order: i + 1 },
      })
    }
  })

  const steps = await prisma.workflowStep.findMany({
    where: { workflowId },
    orderBy: { order: 'asc' },
  })

  res.json({ steps })
}

export async function reorderSteps(req: AuthRequest, res: Response) {
  const userId = req.userId!
  const workflowId = getParam(req.params.id)
  const { stepIds } = reorderStepsSchema.parse(req.body)

  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    include: { steps: { select: { id: true } } },
  })

  if (!workflow) {
    res.status(404).json({ error: 'Workflow not found.' })
    return
  }

  const existingIds = new Set(workflow.steps.map((s) => s.id))
  if (
    stepIds.length !== existingIds.size ||
    stepIds.some((id) => !existingIds.has(id))
  ) {
    res.status(400).json({ error: 'Step list does not match workflow steps.' })
    return
  }

  await prisma.$transaction(
    stepIds.map((id, index) =>
      prisma.workflowStep.update({
        where: { id },
        data: { order: index + 1 },
      }),
    ),
  )

  const steps = await prisma.workflowStep.findMany({
    where: { workflowId },
    orderBy: { order: 'asc' },
  })

  res.json({ steps })
}

