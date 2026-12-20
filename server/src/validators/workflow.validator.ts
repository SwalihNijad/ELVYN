import { z } from 'zod'

export const workflowStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'PAUSED'])

export const stepInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Step title must be at least 2 characters.')
    .max(120, 'Step title is too long.'),
  instruction: z
    .string()
    .trim()
    .min(5, 'Step instruction must be at least 5 characters.')
    .max(2000, 'Step instruction is too long.'),
})

export const createWorkflowSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Title must be at least 2 characters.')
    .max(120, 'Title must be at most 120 characters.'),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(1000, 'Description must be at most 1000 characters.'),
  category: z.string().trim().min(2).max(50).optional().default('General'),
  status: workflowStatusSchema.optional().default('DRAFT'),
  steps: z.array(stepInputSchema).max(12).optional().default([]),
})

export const updateWorkflowSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Title must be at least 2 characters.')
      .max(120, 'Title must be at most 120 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .min(5, 'Description must be at least 5 characters.')
      .max(1000, 'Description must be at most 1000 characters.')
      .optional(),
    category: z.string().trim().min(2).max(50).optional(),
    status: workflowStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  })

export const reorderStepsSchema = z.object({
  stepIds: z
    .array(z.string().min(1))
    .min(1, 'At least one step ID is required.'),
})

