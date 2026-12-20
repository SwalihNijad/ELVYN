import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env, isDatabaseConfigured, isGeminiConfigured } from './config/env.js'
import { prisma } from './lib/prisma.js'
import { errorHandler } from './middleware/errorHandler.js'
import aiRoutes from './routes/ai.routes.js'
import authRoutes from './routes/auth.routes.js'
import workflowRoutes from './routes/workflow.routes.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const clientDistPath = path.resolve(__dirname, '../../client/dist')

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

// Keep unknown API endpoints returning JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' })
})

// Serve built React frontend in single-service production mode
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(path.join(clientDistPath, 'index.html'))
  })
} else {
  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' })
  })
}

app.use(errorHandler)
