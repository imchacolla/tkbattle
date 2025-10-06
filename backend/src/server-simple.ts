import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { PrismaClient } from '@prisma/client'

const app = express()
const port = process.env.PORT || 3000

// Initialize Prisma Client
const prisma = new PrismaClient()

// Middleware
app.use(helmet())
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true,
  }),
)
app.use(express.json())

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    message: 'Sistema de Torneos de Taekwondo funcionando correctamente',
  })
})

// Test database connection
app.get('/api/test', async (req, res) => {
  try {
    const userCount = await prisma.user.count()
    const tournamentCount = await prisma.tournament.count()
    const competitorCount = await prisma.competitor.count()

    res.json({
      message: 'Base de datos conectada exitosamente',
      data: {
        usuarios: userCount,
        torneos: tournamentCount,
        competidores: competitorCount,
      },
    })
  } catch (error) {
    res.status(500).json({
      error: 'Error connecting to database',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Get all users endpoint
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    })
    res.json(users)
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching users',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Get all tournaments endpoint
app.get('/api/tournaments', async (req, res) => {
  try {
    const tournaments = await prisma.tournament.findMany({
      include: {
        organizer: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        categories: true,
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    })
    res.json(tournaments)
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching tournaments',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Global error handler
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error('Error:', err)
    res.status(500).json({
      error: 'Internal Server Error',
      message:
        process.env.NODE_ENV === 'development'
          ? err.message
          : 'Something went wrong',
    })
  },
)

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
  })
})

// Start server
app.listen(port, () => {
  console.log('🚀 Sistema de Torneos de Taekwondo iniciado')
  console.log(`📡 Servidor ejecutándose en http://localhost:${port}`)
  console.log(`🔍 Health check: http://localhost:${port}/health`)
  console.log(`🧪 Test database: http://localhost:${port}/api/test`)
  console.log(`👥 Ver usuarios: http://localhost:${port}/api/users`)
  console.log(`🏆 Ver torneos: http://localhost:${port}/api/tournaments`)

  console.log('\n🔐 Credenciales de prueba:')
  console.log('Admin: admin@taekwondo.com / 123456')
  console.log('Organizador: organizador@taekwondo.com / 123456')
  console.log('Competidor: juan.perez@email.com / 123456')
})

export default app
