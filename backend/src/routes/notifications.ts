import { Router } from 'express'

const router = Router()

/**
 * @swagger
 * tags:
 *   name: Notifications
 *   description: Gestión de notificaciones
 */

router.get('/', (req: any, res: any) => {
  res.json({ message: 'Get notifications - TO BE IMPLEMENTED' })
})

router.post('/', (req: any, res: any) => {
  res.json({ message: 'Create notification - TO BE IMPLEMENTED' })
})

export default router
