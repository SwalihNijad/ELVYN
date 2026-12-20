import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env, isDatabaseConfigured, isGeminiConfigured } from './config/env.js'
import { prisma } from './lib/prisma.js'
import { errorHandler } from './middleware/errorHandler.js'
import aiRoutes from './routes/ai.routes.js'
import authRoutes from './routes/auth.routes.js'
import workflowRoutes from './routes/workflow.routes.js'

export const app = express()

const allowedOrigins = [
  env.CLIENT_URL.replace(/\/+$/, ''),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]

app.use(helmet())
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', async (_req, res) => {
  let database: 'connected' | 'unreachable' | 'not_configured' = 'not_configured'

  if (isDatabaseConfigured) {
    try {
      await prisma.$queryRaw`SELECT 1`
      database = 'connected'
    } catch {
      database = 'unreachable'
    }
  }

  res.json({
    status: 'ok',
    service: 'elvyn-api',
    database,
    aiConfigured: isGeminiConfigured,
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/workflows', workflowRoutes)
app.use('/api/ai', aiRoutes)

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' })
})

app.use(errorHandler)

