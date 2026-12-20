import type { NextFunction, Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { AppError } from '../lib/gemini.js'

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message })
    return
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
    res.status(400).json({
      error: details[0]?.message || 'Validation failed.',
      details,
    })
    return
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: 'A record with that value already exists.' })
      return
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Requested record was not found.' })
      return
    }
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      error:
        'Database connection failed. Check DATABASE_URL in server/.env and ensure PostgreSQL is running.',
    })
    return
  }

  console.error('[Unhandled Error]', err)
  res.status(500).json({ error: 'An unexpected server error occurred.' })
}

