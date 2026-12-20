import { GoogleGenAI, Type } from '@google/genai'
import { env, isGeminiConfigured } from '../config/env.js'

export class AppError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 500) {
    super(message)
    this.statusCode = statusCode
    this.name = 'AppError'
  }
}

export interface GeneratedWorkflow {
  title: string
  description: string
  category: string
  steps: Array<{
    title: string
    instruction: string
  }>
}

function getClient(): GoogleGenAI {
  if (!isGeminiConfigured || !env.GEMINI_API_KEY) {
    throw new AppError(
      'Gemini API key is not configured. Add GEMINI_API_KEY to server/.env and restart the backend.',
      503,
    )
  }
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
}

export async function generateWorkflowFromGoal(
  goal: string,
): Promise<GeneratedWorkflow> {
  const ai = getClient()

  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: `You are an expert workflow architect for ELVYN, an AI-powered workflow management app.
Turn the user's goal into a practical, actionable workflow with 3 to 6 clear sequential steps.
Each step should have a concise title and a specific instruction that an AI assistant can execute against user input.

User goal:
${goal}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  instruction: { type: Type.STRING },
                },
                required: ['title', 'instruction'],
              },
            },
          },
          required: ['title', 'description', 'category', 'steps'],
        },
      },
    })

    const text = response.text
    if (!text) {
      throw new AppError('Gemini returned an empty response.', 502)
    }

    const parsed = JSON.parse(text) as GeneratedWorkflow
    if (
      !parsed.title ||
      !parsed.description ||
      !Array.isArray(parsed.steps) ||
      parsed.steps.length === 0
    ) {
      throw new AppError('Gemini returned an invalid workflow structure.', 502)
    }

    return {
      title: parsed.title.trim(),
      description: parsed.description.trim(),
      category: (parsed.category || 'General').trim(),
      steps: parsed.steps.slice(0, 8).map((step) => ({
        title: step.title.trim(),
        instruction: step.instruction.trim(),
      })),
    }
  } catch (error) {
    if (error instanceof AppError) throw error
    console.error('[Gemini generateWorkflow error]', error)
    throw new AppError(
      error instanceof Error
        ? `Failed to generate workflow with Gemini: ${error.message}`
        : 'Failed to generate workflow with Gemini.',
      502,
    )
  }
}

export async function executeWorkflowWithGemini(params: {
  title: string
  description: string
  steps: Array<{ order: number; title: string; instruction: string }>
  input: string
}): Promise<string> {
  const ai = getClient()

  const stepsBlock =
    params.steps.length > 0
      ? params.steps
          .map(
            (step) =>
              `Step ${step.order}: ${step.title}\nInstruction: ${step.instruction}`,
          )
          .join('\n\n')
      : 'No explicit steps defined. Analyze the input and fulfill the workflow description clearly.'

  const prompt = `You are executing an automated AI workflow inside ELVYN.

Workflow Title: ${params.title}
Workflow Description: ${params.description}

Workflow Steps:
${stepsBlock}

User Input:
${params.input}

Execute every step in order. Format your output cleanly using clear markdown headings (one section per step) followed by a concise "Final Summary" section.`

  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
    })

    const text = response.text?.trim()
    if (!text) {
      throw new AppError('Gemini returned an empty execution result.', 502)
    }

    return text
  } catch (error) {
    if (error instanceof AppError) throw error
    console.error('[Gemini executeWorkflow error]', error)
    throw new AppError(
      error instanceof Error
        ? `Gemini execution failed: ${error.message}`
        : 'Gemini execution failed.',
      502,
    )
  }
}

