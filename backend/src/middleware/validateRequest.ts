import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'

export const validateRequest = (schema: z.ZodSchema<any>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = schema.safeParse(req.body)

      if (!result.success) {
        res.status(400).json({
          success: false,
          message: 'Datos de entrada inválidos',
          errors: result.error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        })
        return
      }

      req.body = result.data
      next()
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error de validación',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }
}
