import { Router } from 'express'

const router = Router()

/**
 * @swagger
 * tags:
 *   name: Streams
 *   description: Gestión de transmisiones en vivo
 */

router.get('/', (req: any, res: any) => {
  res.json({ message: 'Get streams - TO BE IMPLEMENTED' })
})

router.post('/', (req: any, res: any) => {
  res.json({ message: 'Create stream - TO BE IMPLEMENTED' })
})

export default router
