import type { Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { prisma } from '../lib/prisma.js'
import type { AuthRequest } from '../middleware/auth.js'
import { loginSchema, registerSchema } from '../validators/auth.validator.js'

function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  })
}

export async function register(req: AuthRequest, res: Response) {
  const data = registerSchema.parse(req.body)

  const existing = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  })

  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' })
    return
  }

  const passwordHash = await bcrypt.hash(data.password, 10)
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  })

  const token = signToken(user.id)
  res.status(201).json({ token, user })
}

export async function login(req: AuthRequest, res: Response) {
  const data = loginSchema.parse(req.body)

  const user = await prisma.user.findUnique({
    where: { email: data.email },
  })

  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' })
    return
  }

  const isMatch = await bcrypt.compare(data.password, user.passwordHash)
  if (!isMatch) {
    res.status(401).json({ error: 'Invalid email or password.' })
    return
  }

  const token = signToken(user.id)
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  })
}

export async function getMe(req: AuthRequest, res: Response) {
  const userId = req.userId
  if (!userId) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  })

  if (!user) {
    res.status(404).json({ error: 'User account not found.' })
    return
  }

  res.json({ user })
}

