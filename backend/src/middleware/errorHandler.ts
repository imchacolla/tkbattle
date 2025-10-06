import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'

export interface ApiError extends Error {
  statusCode?: number
  isOperational?: boolean
}

export class AppError extends Error implements ApiError {
  public readonly statusCode: number
  public readonly isOperational: boolean

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
  ) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }
}

export const errorHandler = (
  error: ApiError | ZodError,
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  let statusCode = 500
  let message = 'Error interno del servidor'
  let details: any = null

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    statusCode = 400
    message = 'Error de validación'
    details = error.errors.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code,
    }))
  }
  // Handle custom API errors
  else if (error instanceof AppError) {
    statusCode = error.statusCode
    message = error.message
  }
  // Handle known error types
  else if (error.name === 'ValidationError') {
    statusCode = 400
    message = 'Error de validación'
  } else if (error.name === 'UnauthorizedError') {
    statusCode = 401
    message = 'No autorizado'
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Token inválido'
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Token expirado'
  }
  // Handle Prisma errors
  else if (error.name === 'PrismaClientKnownRequestError') {
    statusCode = 400
    message = 'Error en la base de datos'
  } else if (error.name === 'PrismaClientValidationError') {
    statusCode = 400
    message = 'Error de validación en la base de datos'
  }

  // Log error for debugging
  if (statusCode >= 500) {
    console.error('🔥 Server Error:', {
      message: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      body: req.body,
      params: req.params,
      query: req.query,
      timestamp: new Date().toISOString(),
    })
  } else {
    console.warn('⚠️  Client Error:', {
      message: error.message,
      url: req.url,
      method: req.method,
      statusCode,
      timestamp: new Date().toISOString(),
    })
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details && { details }),
      ...(process.env.NODE_ENV === 'development' && {
        stack: error.stack,
        name: error.name,
      }),
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  })
}

// Async error wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

// 404 handler
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const error = new AppError(`Ruta no encontrada: ${req.originalUrl}`, 404)
  next(error)
}
