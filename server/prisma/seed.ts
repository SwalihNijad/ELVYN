import bcrypt from 'bcryptjs'
import { PrismaClient, WorkflowStatus } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const email = 'demo@elvyn.app'
  const passwordHash = await bcrypt.hash('DemoPass123!', 10)

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Demo User',
      email,
      passwordHash,
    },
  })

  const existingCount = await prisma.workflow.count({
    where: { userId: user.id },
  })

  if (existingCount > 0) {
    console.log('Seed skipped: demo workflows already exist.')
    return
  }

  await prisma.workflow.create({
    data: {
      title: 'Lead Intake & Reply',
      description:
        'Summarize incoming customer inquiries and draft a clear, helpful follow-up email.',
      category: 'Sales',
      status: WorkflowStatus.ACTIVE,
      userId: user.id,
      steps: {
        create: [
          {
            order: 1,
            title: 'Extract Key Intent',
            instruction:
              'Identify the sender goal, urgency level, and any product or pricing questions.',
          },
          {
            order: 2,
            title: 'Summarize Requirements',
            instruction:
              'Write 3 concise bullet points capturing what the lead needs.',
          },
          {
            order: 3,
            title: 'Draft Follow-Up Email',
            instruction:
              'Compose a polite, action-oriented reply proposing a clear next step.',
          },
        ],
      },
    },
  })

  await prisma.workflow.create({
    data: {
      title: 'Weekly Status Digest',
      description:
        'Turn raw team updates into an executive-ready weekly summary with blockers and next actions.',
      category: 'Operations',
      status: WorkflowStatus.DRAFT,
      userId: user.id,
      steps: {
        create: [
          {
            order: 1,
            title: 'Group Highlights',
            instruction:
              'Organize completed items under clear themes or workstreams.',
          },
          {
            order: 2,
            title: 'Flag Blockers & Risks',
            instruction:
              'Highlight anything delayed, blocked, or requiring a decision.',
          },
          {
            order: 3,
            title: 'List Next Week Priorities',
            instruction:
              'Output the top 3 concrete priorities with suggested owners if mentioned.',
          },
        ],
      },
    },
  })

  console.log('Seed completed! Demo login: demo@elvyn.app / DemoPass123!')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

