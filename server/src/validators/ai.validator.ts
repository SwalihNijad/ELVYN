import { z } from 'zod'

export const generateWorkflowSchema = z.object({
  goal: z
    .string()
    .trim()
    .min(10, 'Describe your workflow goal in at least 10 characters.')
    .max(1500, 'Goal description is too long.'),
})

export const runWorkflowSchema = z.object({
  input: z
    .string()
    .trim()
    .min(3, 'Provide at least 3 characters of input to run this workflow.')
    .max(8000, 'Input text is too long (max 8000 characters).'),
})

