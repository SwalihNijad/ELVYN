import { Router } from 'express'
import {
  addStep,
  createWorkflow,
  deleteStep,
  deleteWorkflow,
  getWorkflow,
  listWorkflows,
  reorderSteps,
  updateStep,
  updateWorkflow,
} from '../controllers/workflow.controller.js'
import { runWorkflow } from '../controllers/ai.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth)

router.get('/', listWorkflows)
router.post('/', createWorkflow)
router.get('/:id', getWorkflow)
router.put('/:id', updateWorkflow)
router.delete('/:id', deleteWorkflow)

router.post('/:id/steps', addStep)
router.put('/:id/steps/reorder', reorderSteps)
router.put('/:id/steps/:stepId', updateStep)
router.delete('/:id/steps/:stepId', deleteStep)

router.post('/:id/run', runWorkflow)

export default router

