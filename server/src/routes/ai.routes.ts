import { Router } from 'express'
import { generateWorkflow } from '../controllers/ai.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth)
router.post('/generate-workflow', generateWorkflow)

export default router

