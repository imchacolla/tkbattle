import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import { createServer } from 'http'
import { Server } from 'socket.io'
import swaggerUi from 'swagger-ui-express'
import swaggerJsdoc from 'swagger-jsdoc'
import dotenv from 'dotenv'
import rateLimit from 'express-rate-limit'
import { PrismaClient } from '@prisma/client'

// Import routes
import authRoutes from './routes/auth'
import tournamentsRoutes from './routes/tournaments'
import competitorsRoutes from './routes/competitors'
import categoriesRoutes from './routes/categories'
import clubsRoutes from './routes/clubs'
import registrationsRoutes from './routes/registrations'
import matchesRoutes from './routes/matches_new'
import combatRoutes from './routes/combat'
import judgesRoutes from './routes/judges'
import wtScoringRoutes, { setWTScoringService } from './routes/wt-scoring'
import hardwareRoutes from './routes/hardware'
// import configurationRoutes from './routes/configuration'

// Import services
import { SerialPortService } from './services/SerialPortService'
import { WebSocketService } from './services/WebSocketService'
import WTScoringService from './services/WTScoringService'
import { errorHandler } from './middleware/errorHandler'

// Load environment variables
dotenv.config()

const app = express()
const server = createServer(app)
const prisma = new PrismaClient()

const io = new Server(server, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3001',
      'http://localhost:5173', // Puerto de Vite
      'http://localhost:3000', // Puerto local adicional
    ],
    methods: ['GET', 'POST'],
  },
})

const PORT = process.env.PORT || 3000

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Aumentado para APIs de hardware que necesitan polling
  message: 'Demasiadas solicitudes desde esta IP, intenta de nuevo más tarde.',
})

// Rate limiter más permisivo para APIs de hardware
const hardwareLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 200, // 200 peticiones por minuto para hardware
  message: 'Límite de consultas de hardware excedido',
})

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Taekwondo Tournament System API',
      version: '1.0.0',
      description:
        'API completa para sistema de gestión de torneos de taekwondo',
      contact: {
        name: 'Tournament System Support',
        email: 'support@tournament.com',
      },
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Servidor de desarrollo',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: {
              type: 'string',
              enum: ['ADMIN', 'JUDGE', 'ORGANIZER', 'USER'],
            },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Tournament: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            location: { type: 'string' },
            status: {
              type: 'string',
              enum: ['DRAFT', 'PUBLISHED', 'ONGOING', 'COMPLETED', 'CANCELLED'],
            },
            maxCompetitors: { type: 'integer' },
            registrationDeadline: { type: 'string', format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Competitor: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            dateOfBirth: { type: 'string', format: 'date' },
            gender: { type: 'string', enum: ['MALE', 'FEMALE'] },
            weight: { type: 'number' },
            height: { type: 'number' },
            belt: { type: 'string' },
            country: { type: 'string' },
            clubId: { type: 'string' },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Category: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            minAge: { type: 'integer' },
            maxAge: { type: 'integer' },
            minWeight: { type: 'number' },
            maxWeight: { type: 'number' },
            gender: { type: 'string', enum: ['MALE', 'FEMALE', 'MIXED'] },
            belt: { type: 'string' },
            tournamentId: { type: 'string' },
          },
        },
        Club: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            country: { type: 'string' },
            city: { type: 'string' },
            address: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string', format: 'email' },
            isActive: { type: 'boolean' },
          },
        },
        Registration: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            tournamentId: { type: 'string' },
            competitorId: { type: 'string' },
            categoryId: { type: 'string' },
            status: {
              type: 'string',
              enum: ['PENDING', 'CONFIRMED', 'REJECTED'],
            },
            registeredAt: { type: 'string', format: 'date-time' },
          },
        },
        TournamentMatch: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            tournamentId: { type: 'string' },
            categoryId: { type: 'string' },
            round: { type: 'string' },
            phase: { type: 'string' },
            redCompetitorId: { type: 'string' },
            blueCompetitorId: { type: 'string' },
            winnerId: { type: 'string' },
            redScore: { type: 'integer' },
            blueScore: { type: 'integer' },
            status: {
              type: 'string',
              enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
            },
            scheduledAt: { type: 'string', format: 'date-time' },
            completedAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './src/schemas/*.ts'], // paths to files containing OpenAPI definitions
}

const specs = swaggerJsdoc(swaggerOptions)

// Middleware
app.use(helmet())
app.use(compression())
app.use(morgan('combined'))
app.use(limiter)
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3001',
      'http://localhost:5173', // Puerto de Vite
      'http://localhost:3000', // Puerto local adicional
    ],
    credentials: true,
  }),
)
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Swagger documentation
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Taekwondo API Documentation',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
  }),
)

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check endpoint
 *     description: Verifica el estado del servidor y retorna información básica
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Servidor funcionando correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "OK"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Tiempo de ejecución en segundos
 *                 environment:
 *                   type: string
 *                   example: "development"
 */
// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  })
})

/**
 * @swagger
 * /api/test:
 *   get:
 *     summary: Database connection test
 *     description: Prueba la conexión a la base de datos y retorna estadísticas básicas
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Base de datos conectada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Base de datos conectada exitosamente ✅"
 *                 data:
 *                   type: object
 *                   properties:
 *                     usuarios:
 *                       type: number
 *                     torneos:
 *                       type: number
 *                     competidores:
 *                       type: number
 *                     categorias:
 *                       type: number
 *                     clubs:
 *                       type: number
 *                     registraciones:
 *                       type: number
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       500:
 *         description: Error de conexión a la base de datos
 */
// Database test endpoint
app.get('/api/test', async (req, res) => {
  try {
    const userCount = await prisma.user.count()
    const tournamentCount = await prisma.tournament.count()
    const competitorCount = await prisma.competitor.count()
    const categoryCount = await prisma.category.count()
    const clubCount = await prisma.club.count()
    const registrationCount = await prisma.registration.count()

    res.json({
      message: 'Base de datos conectada exitosamente ✅',
      data: {
        usuarios: userCount,
        torneos: tournamentCount,
        competidores: competitorCount,
        categorias: categoryCount,
        clubs: clubCount,
        registraciones: registrationCount,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    res.status(500).json({
      error: 'Error connecting to database ❌',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get all users (testing endpoint)
 *     description: Obtiene todos los usuarios del sistema (solo para testing)
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Lista de usuarios obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       firstName:
 *                         type: string
 *                       lastName:
 *                         type: string
 *                       email:
 *                         type: string
 *                       role:
 *                         type: string
 *                       isActive:
 *                         type: boolean
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                 count:
 *                   type: number
 *       500:
 *         description: Error al obtener usuarios
 */
// Get all users endpoint (for testing)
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
    res.json({
      message: 'Usuarios obtenidos exitosamente',
      data: users,
      count: users.length,
    })
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching users',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Get all tournaments endpoint (for testing)
app.get('/api/tournaments-list', async (req, res) => {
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
    res.json({
      message: 'Torneos obtenidos exitosamente',
      data: tournaments,
      count: tournaments.length,
    })
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching tournaments',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Simulador de controles de taekwondo
let liveData: any[] = []
let systemLogs: any[] = []

// Función para agregar logs del sistema
function addSystemLog(type: string, message: string, data?: any) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    type: type, // 'info', 'control', 'websocket', 'error', 'hardware'
    message: message,
    data: data || null,
    id: Math.random().toString(36).substr(2, 9),
  }

  systemLogs.push(logEntry)

  // Mantener solo los últimos 100 logs
  if (systemLogs.length > 100) {
    systemLogs = systemLogs.slice(-100)
  }

  // Log en consola con colores
  const emoji =
    type === 'control'
      ? '🎮'
      : type === 'websocket'
      ? '⚡'
      : type === 'error'
      ? '❌'
      : type === 'hardware'
      ? '🔌'
      : 'ℹ️'
  console.log(
    `${emoji} [${type.toUpperCase()}] ${message}`,
    data ? JSON.stringify(data, null, 2) : '',
  )

  // Emitir log por WebSocket
  webSocketService.broadcast('system:log', logEntry)
}

// Endpoint para simular datos de controles
app.post('/api/simulate-control', (req, res) => {
  const { control, action, power, competitor } = req.body

  addSystemLog('control', 'Datos recibidos del control simulado', req.body)

  // Simular diferentes tipos de acciones de los controles
  const simulatedData = {
    timestamp: new Date().toISOString(),
    control: control || 'left', // left, right, center
    action: action || 'hit', // hit, block, penalty
    power: power || Math.floor(Math.random() * 100) + 1,
    competitor: competitor || (Math.random() > 0.5 ? 'blue' : 'red'),
    zone: ['head', 'body', 'leg'][Math.floor(Math.random() * 3)],
    points: Math.floor(Math.random() * 4) + 1,
    rawData: Math.floor(Math.random() * (0xef - 0xc1) + 0xc1)
      .toString(16)
      .toUpperCase(),
  }

  addSystemLog('control', 'Datos procesados del control', simulatedData)

  // Agregar a datos en vivo
  liveData.push(simulatedData)

  // Mantener solo los últimos 50 eventos
  if (liveData.length > 50) {
    liveData = liveData.slice(-50)
  }

  // Emitir evento por WebSocket
  addSystemLog('websocket', 'Enviando datos por WebSocket', {
    matchId: 1,
    competitor: simulatedData.competitor,
    points: simulatedData.points,
  })

  webSocketService.broadcastMatchScoring(1, {
    judgeId: 'system',
    action: simulatedData.action,
    competitor: simulatedData.competitor,
    points: simulatedData.points,
    timestamp: simulatedData.timestamp,
  })

  res.json({
    message: 'Datos del control simulados exitosamente',
    data: simulatedData,
    totalEvents: liveData.length,
  })
})

// Endpoint para obtener datos en tiempo real
app.get('/api/live-data', (req, res) => {
  res.json({
    message: 'Datos de controles en tiempo real',
    data: liveData,
    count: liveData.length,
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para limpiar datos de prueba
app.delete('/api/live-data', (req, res) => {
  liveData = []
  addSystemLog('info', 'Datos de prueba limpiados')
  res.json({
    message: 'Datos de prueba limpiados',
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para ver logs del sistema
app.get('/api/logs', (req, res) => {
  const { type, limit = 50 } = req.query

  let filteredLogs = systemLogs

  if (type) {
    filteredLogs = systemLogs.filter((log) => log.type === type)
  }

  const limitedLogs = filteredLogs.slice(-Number(limit))

  res.json({
    message: 'Logs del sistema',
    data: limitedLogs,
    count: limitedLogs.length,
    totalLogs: systemLogs.length,
    availableTypes: [...new Set(systemLogs.map((log) => log.type))],
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para limpiar logs
app.delete('/api/logs', (req, res) => {
  systemLogs = []
  addSystemLog('info', 'Logs del sistema limpiados')
  res.json({
    message: 'Logs del sistema limpiados',
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para monitoreo en tiempo real
app.get('/api/monitor', (req, res) => {
  res.json({
    message: 'Estado del sistema en tiempo real',
    data: {
      server: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      },
      events: {
        totalLiveData: liveData.length,
        totalLogs: systemLogs.length,
        recentActivity: liveData.slice(-5),
        recentLogs: systemLogs.slice(-5),
      },
      websocket: {
        connectedClients: webSocketService.getConnectedUsersCount(),
        stats: webSocketService.getStats(),
      },
    },
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para stream de logs en tiempo real (Server-Sent Events)
app.get('/api/live-logs', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Cache-Control',
  })

  // Enviar logs existentes
  res.write(
    `data: ${JSON.stringify({
      type: 'init',
      message: 'Conectado al stream de logs en tiempo real',
      timestamp: new Date().toISOString(),
      existingLogs: systemLogs.slice(-10),
    })}\n\n`,
  )

  // Función para enviar nuevos logs
  const sendLog = (log: any) => {
    res.write(
      `data: ${JSON.stringify({
        type: 'log',
        ...log,
      })}\n\n`,
    )
  }

  // Almacenar la conexión para enviar logs futuros
  const connectionId = Math.random().toString(36).substr(2, 9)

  // Simular envío de log para prueba
  const heartbeat = setInterval(() => {
    res.write(
      `data: ${JSON.stringify({
        type: 'heartbeat',
        timestamp: new Date().toISOString(),
        activeConnections: 1,
      })}\n\n`,
    )
  }, 30000)

  req.on('close', () => {
    clearInterval(heartbeat)
    addSystemLog(
      'info',
      `Cliente desconectado del stream de logs: ${connectionId}`,
    )
  })

  addSystemLog('info', `Cliente conectado al stream de logs: ${connectionId}`)
})

// Endpoint para simular secuencia de botones como si fueran presionados físicamente
app.post('/api/simulate-button-press', (req, res) => {
  const { button, duration = 5 } = req.body

  // Mapeo de botones a valores hexadecimales
  const buttonMapping: { [key: string]: string[] } = {
    'blue-head': [
      '0xC1',
      '0xC2',
      '0xC3',
      '0xC4',
      '0xC5',
      '0xC6',
      '0xC7',
      '0xC8',
    ],
    'blue-body': [
      '0xC9',
      '0xCA',
      '0xCB',
      '0xCC',
      '0xCD',
      '0xCE',
      '0xCF',
      '0xD0',
    ],
    'red-head': [
      '0xD1',
      '0xD2',
      '0xD3',
      '0xD4',
      '0xD5',
      '0xD6',
      '0xD7',
      '0xD8',
    ],
    'red-body': [
      '0xD9',
      '0xDA',
      '0xDB',
      '0xDC',
      '0xDD',
      '0xDE',
      '0xDF',
      '0xE0',
    ],
  }

  const selectedButton = button || 'blue-head'
  const buttonValues =
    buttonMapping[selectedButton] || buttonMapping['blue-head']

  addSystemLog('hardware', `🎮 Simulando presión de botón: ${selectedButton}`, {
    button: selectedButton,
    possibleValues: buttonValues,
    duration: duration,
  })

  let pressCount = 0
  const pressInterval = setInterval(() => {
    // Simular diferentes intensidades de presión
    const randomValue =
      buttonValues[Math.floor(Math.random() * buttonValues.length)]
    const hexValue = parseInt(randomValue.replace('0x', ''), 16)

    // Simular como si llegara del puerto serie
    addSystemLog('hardware', `📡 PUERTO COM3 - Paquete recibido`, {
      port: 'COM3',
      baudRate: 19200,
      rawBytes: randomValue,
      hexValue: randomValue,
      decimalValue: hexValue,
      buttonPressed: selectedButton,
      pressIntensity: Math.floor(Math.random() * 100) + 1,
    })

    // Procesar el dato como hardware real
    let mappedAction: { zone: string; competitor: string; power: number } = {
      zone: 'unknown',
      competitor: 'unknown',
      power: 0,
    }

    if (hexValue >= 0xc1 && hexValue <= 0xc8) {
      mappedAction = {
        zone: 'head',
        competitor: 'blue',
        power: (hexValue - 0xc1) * 12.5,
      }
    } else if (hexValue >= 0xc9 && hexValue <= 0xd0) {
      mappedAction = {
        zone: 'body',
        competitor: 'blue',
        power: (hexValue - 0xc9) * 12.5,
      }
    } else if (hexValue >= 0xd1 && hexValue <= 0xd8) {
      mappedAction = {
        zone: 'head',
        competitor: 'red',
        power: (hexValue - 0xd1) * 12.5,
      }
    } else if (hexValue >= 0xd9 && hexValue <= 0xe0) {
      mappedAction = {
        zone: 'body',
        competitor: 'red',
        power: (hexValue - 0xd9) * 12.5,
      }
    }

    const processedData = {
      timestamp: new Date().toISOString(),
      rawData: randomValue,
      hexValue: hexValue,
      port: 'COM3',
      baudRate: 19200,
      zone: mappedAction.zone,
      competitor: mappedAction.competitor,
      power: mappedAction.power,
      action: 'hit',
      points: Math.ceil(mappedAction.power / 25) || 1,
      buttonPressed: selectedButton,
    }

    addSystemLog(
      'control',
      `🥋 GOLPE DETECTADO - ${mappedAction.competitor.toUpperCase()} en ${mappedAction.zone.toUpperCase()}`,
      {
        competitor: mappedAction.competitor,
        zone: mappedAction.zone,
        power: mappedAction.power,
        points: processedData.points,
        rawHex: randomValue,
      },
    )

    // Agregar a datos en vivo
    liveData.push(processedData)

    // Emitir por WebSocket
    webSocketService.broadcastMatchScoring(1, {
      judgeId: 'hardware',
      action: processedData.action,
      competitor: processedData.competitor,
      points: processedData.points,
      timestamp: processedData.timestamp,
    })

    addSystemLog('websocket', `📡 Datos enviados por WebSocket`, {
      matchId: 1,
      competitor: processedData.competitor,
      points: processedData.points,
      timestamp: processedData.timestamp,
    })

    pressCount++

    if (pressCount >= duration) {
      clearInterval(pressInterval)
      addSystemLog('hardware', `🏁 Simulación de botón completada`, {
        button: selectedButton,
        totalPresses: pressCount,
      })
    }
  }, 800) // Cada 800ms para simular presiones naturales

  res.json({
    message: `Simulando presiones del botón ${selectedButton} por ${duration} segundos`,
    button: selectedButton,
    duration: duration,
    possibleValues: buttonValues,
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para simular secuencia de combate completa
app.post('/api/simulate-match', (req, res) => {
  const { duration = 10 } = req.body // duración en segundos

  addSystemLog(
    'control',
    `Iniciando simulación de combate por ${duration} segundos`,
  )

  let eventCount = 0
  const matchEvents: any[] = []

  const interval = setInterval(() => {
    const event = {
      timestamp: new Date().toISOString(),
      control: ['left', 'right', 'center'][Math.floor(Math.random() * 3)],
      action: ['hit', 'block'][Math.floor(Math.random() * 2)],
      power: Math.floor(Math.random() * 100) + 1,
      competitor: Math.random() > 0.5 ? 'blue' : 'red',
      zone: ['head', 'body', 'leg'][Math.floor(Math.random() * 3)],
      points: Math.floor(Math.random() * 4) + 1,
      eventNumber: eventCount + 1,
    }

    addSystemLog(
      'control',
      `Evento de combate ${eventCount + 1}/${duration}`,
      event,
    )

    matchEvents.push(event)
    liveData.push(event)

    // Emitir por WebSocket
    webSocketService.broadcastMatchScoring(1, {
      judgeId: 'system',
      action: event.action,
      competitor: event.competitor,
      points: event.points,
      timestamp: event.timestamp,
    })

    eventCount++

    if (eventCount >= duration) {
      clearInterval(interval)
      addSystemLog('control', 'Simulación de combate completada', {
        totalEvents: eventCount,
      })
    }
  }, 1000)

  res.json({
    message: `Simulación de combate iniciada por ${duration} segundos`,
    duration: duration,
    timestamp: new Date().toISOString(),
  })
})

// Endpoint para simular datos RAW del hardware (como puerto serie)
app.post('/api/simulate-hardware', (req, res) => {
  const { rawData, port = 'COM3', baudRate = 19200 } = req.body

  // Simular datos hexadecimales como los que envían los controles reales
  const simulatedRawData =
    rawData ||
    ['0xC1', '0xC5', '0xCD', '0xD2', '0xDA', '0xE1', '0xE8', '0xEF'][
      Math.floor(Math.random() * 8)
    ]

  addSystemLog('hardware', `Datos RAW recibidos del puerto ${port}`, {
    port: port,
    baudRate: baudRate,
    rawData: simulatedRawData,
    hexValue: simulatedRawData,
    decimalValue: parseInt(simulatedRawData.replace('0x', ''), 16),
  })

  // Mapear datos hexadecimales a acciones de taekwondo (según el código original)
  const hexValue = parseInt(simulatedRawData.replace('0x', ''), 16)
  let mappedAction: { zone: string; competitor: string; power: number } = {
    zone: 'unknown',
    competitor: 'unknown',
    power: 0,
  }

  if (hexValue >= 0xc1 && hexValue <= 0xc8) {
    mappedAction = {
      zone: 'head',
      competitor: 'blue',
      power: (hexValue - 0xc1) * 12.5,
    }
  } else if (hexValue >= 0xc9 && hexValue <= 0xd0) {
    mappedAction = {
      zone: 'body',
      competitor: 'blue',
      power: (hexValue - 0xc9) * 12.5,
    }
  } else if (hexValue >= 0xd1 && hexValue <= 0xd8) {
    mappedAction = {
      zone: 'head',
      competitor: 'red',
      power: (hexValue - 0xd1) * 12.5,
    }
  } else if (hexValue >= 0xd9 && hexValue <= 0xe0) {
    mappedAction = {
      zone: 'body',
      competitor: 'red',
      power: (hexValue - 0xd9) * 12.5,
    }
  }

  const processedData = {
    timestamp: new Date().toISOString(),
    rawData: simulatedRawData,
    hexValue: hexValue,
    port: port,
    baudRate: baudRate,
    zone: mappedAction.zone,
    competitor: mappedAction.competitor,
    power: mappedAction.power,
    action: 'hit',
    points: Math.ceil(mappedAction.power / 25) || 1,
  }

  addSystemLog('control', 'Datos del hardware procesados', processedData)

  // Agregar a datos en vivo
  liveData.push(processedData)

  // Emitir por WebSocket
  webSocketService.broadcastMatchScoring(1, {
    judgeId: 'hardware',
    action: processedData.action,
    competitor: processedData.competitor,
    points: processedData.points,
    timestamp: processedData.timestamp,
  })

  res.json({
    message: 'Datos de hardware simulados exitosamente',
    data: processedData,
    totalEvents: liveData.length,
  })
})

// Endpoint para mostrar mapeo de botones/controles
app.get('/api/button-mapping', (req, res) => {
  res.json({
    message: 'Mapeo de botones de control de taekwondo',
    mapping: {
      'blue-head': {
        description: 'Competidor AZUL - Golpes a la CABEZA',
        hexRange: '0xC1 - 0xC8',
        decimalRange: '193 - 200',
        values: [
          '0xC1',
          '0xC2',
          '0xC3',
          '0xC4',
          '0xC5',
          '0xC6',
          '0xC7',
          '0xC8',
        ],
        powerRange: '0 - 87.5',
        maxPoints: 4,
      },
      'blue-body': {
        description: 'Competidor AZUL - Golpes al CUERPO',
        hexRange: '0xC9 - 0xD0',
        decimalRange: '201 - 208',
        values: [
          '0xC9',
          '0xCA',
          '0xCB',
          '0xCC',
          '0xCD',
          '0xCE',
          '0xCF',
          '0xD0',
        ],
        powerRange: '0 - 87.5',
        maxPoints: 4,
      },
      'red-head': {
        description: 'Competidor ROJO - Golpes a la CABEZA',
        hexRange: '0xD1 - 0xD8',
        decimalRange: '209 - 216',
        values: [
          '0xD1',
          '0xD2',
          '0xD3',
          '0xD4',
          '0xD5',
          '0xD6',
          '0xD7',
          '0xD8',
        ],
        powerRange: '0 - 87.5',
        maxPoints: 4,
      },
      'red-body': {
        description: 'Competidor ROJO - Golpes al CUERPO',
        hexRange: '0xD9 - 0xE0',
        decimalRange: '217 - 224',
        values: [
          '0xD9',
          '0xDA',
          '0xDB',
          '0xDC',
          '0xDD',
          '0xDE',
          '0xDF',
          '0xE0',
        ],
        powerRange: '0 - 87.5',
        maxPoints: 4,
      },
    },
    examples: {
      '0xC1': { competitor: 'blue', zone: 'head', power: 0, points: 1 },
      '0xC8': { competitor: 'blue', zone: 'head', power: 87.5, points: 4 },
      '0xD5': { competitor: 'red', zone: 'head', power: 50, points: 2 },
      '0xE0': { competitor: 'red', zone: 'body', power: 87.5, points: 4 },
    },
    usage: {
      simulateButton: 'POST /api/simulate-button-press',
      simulateHardware: 'POST /api/simulate-hardware',
      viewLogs: 'GET /api/logs',
      liveStream: 'GET /api/live-logs',
    },
  })
})

// Endpoint para listar puertos serie disponibles
app.get('/api/serial-ports', async (req, res) => {
  try {
    // Importar SerialPort solo cuando se necesite
    const { SerialPort } = await import('serialport')
    const ports = await SerialPort.list()

    const availablePorts = ports.map((port) => ({
      path: port.path,
      manufacturer: port.manufacturer,
      serialNumber: port.serialNumber,
      locationId: port.locationId,
      vendorId: port.vendorId,
      productId: port.productId,
    }))

    addSystemLog('hardware', 'Puertos serie detectados', {
      ports: availablePorts,
    })

    res.json({
      message: 'Puertos serie disponibles',
      ports: availablePorts,
      count: availablePorts.length,
      recommendation:
        availablePorts.length > 0
          ? 'Conecta tu control de taekwondo y úsalo con POST /api/connect-serial'
          : 'No se detectaron puertos serie. Verifica que el control esté conectado.',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    res.status(500).json({
      error: 'Error al listar puertos serie',
      message: errorMessage,
      suggestion:
        'El control podría no estar conectado o el driver no está instalado',
    })
  }
})

// Endpoint para conectar a un puerto serie específico
app.post('/api/connect-serial', async (req, res) => {
  try {
    const { port, baudRate = 19200 } = req.body

    if (!port) {
      return res.status(400).json({
        error: 'Puerto requerido',
        message: 'Especifica el puerto serie (ej: /dev/cu.usbserial-XXXX)',
      })
    }

    if (serialPortService) {
      serialPortService.disconnect()
    }

    // Crear nueva instancia del servicio con puerto específico
    process.env.SERIAL_PORT_PATH = port
    process.env.SERIAL_BAUD_RATE = baudRate.toString()

    serialPortService = new SerialPortService(
      webSocketService,
      wtScoringService,
    )
    await serialPortService.initialize()

    addSystemLog('hardware', `✅ Conectado al puerto serie ${port}`, {
      port,
      baudRate,
    })

    return res.json({
      message: `Conectado exitosamente al puerto ${port}`,
      port: port,
      baudRate: baudRate,
      status: 'connected',
      instruction:
        'Ahora presiona los botones del control para ver los datos en tiempo real',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    addSystemLog('error', `❌ Error al conectar puerto serie`, {
      error: errorMessage,
    })

    return res.status(500).json({
      error: 'Error al conectar puerto serie',
      message: errorMessage,
      suggestion:
        'Verifica que el puerto esté disponible y el control conectado',
    })
  }
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/tournaments', tournamentsRoutes)
app.use('/api/competitors', competitorsRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/clubs', clubsRoutes)
app.use('/api/registrations', registrationsRoutes)
app.use('/api/matches', matchesRoutes)
app.use('/api/tournament-matches', matchesRoutes) // Rutas específicas para matches de torneo
app.use('/api/combat', combatRoutes)
app.use('/api/combat/judges', judgesRoutes)
app.use('/api/wt-scoring', wtScoringRoutes)
app.use('/api/hardware', hardwareLimiter, hardwareRoutes)
// app.use('/api/configuration', configurationRoutes)

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: '🥋 Bienvenido al Sistema de Torneos de Taekwondo',
    version: '1.0.0',
    documentation: '/api-docs',
    endpoints: {
      auth: '/api/auth',
      tournaments: '/api/tournaments',
      competitors: '/api/competitors',
      matches: '/api/matches',
      clubs: '/api/clubs',
      registrations: '/api/registrations',
      notifications: '/api/notifications',
      streams: '/api/streams',
      hardware: '/api/hardware',
    },
  })
})

// Error handling middleware
app.use(errorHandler)

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint no encontrado',
    path: req.originalUrl,
    method: req.method,
  })
})

// Initialize services
let serialPortService: SerialPortService
let webSocketService: WebSocketService
let wtScoringService: WTScoringService

async function initializeServices() {
  try {
    // Initialize WebSocket service
    webSocketService = new WebSocketService(io)
    WebSocketService.setInstance(webSocketService) // Set singleton instance
    console.log('✅ WebSocket service initialized')

    // Initialize WT Scoring service
    wtScoringService = new WTScoringService(webSocketService)
    setWTScoringService(wtScoringService)
    await wtScoringService.initializeHardwareMapping()
    console.log('✅ WT Scoring service initialized')

    // Initialize Serial Port service
    const serialPortEnabled = process.env.SERIAL_PORT_ENABLED === 'true'

    if (serialPortEnabled) {
      try {
        console.log('🔌 Inicializando puerto serie...')
        serialPortService = new SerialPortService(
          webSocketService,
          wtScoringService,
        )
        await serialPortService.initialize()
        addSystemLog(
          'hardware',
          '✅ Puerto serie habilitado - Listo para recibir datos del control',
        )
        console.log('✅ Serial port service initialized')
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        addSystemLog('error', '❌ Error al inicializar puerto serie', {
          error: errorMessage,
        })
        console.log(
          '⚠️  Serial port service disabled - will use simulation mode',
        )
        console.log('   Error details:', errorMessage)
      }
    } else {
      console.log(
        '⚠️  Serial port service disabled (check SERIAL_PORT_ENABLED in .env)',
      )
    }
  } catch (error) {
    console.error('❌ Error initializing services:', error)
    console.log('⚠️  Server will continue without serial port functionality')
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully')
  server.close(() => {
    console.log('Process terminated')
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully')
  // Graceful shutdown for serial port
  if (serialPortService) {
    serialPortService.disconnect()
  }
  server.close(() => {
    console.log('Process terminated')
  })
})

// Start server
server.listen(PORT, async () => {
  console.log(`
🥋 ========================================
   TAEKWONDO TOURNAMENT SYSTEM
========================================
🚀 Server running on port: ${PORT}
📚 API Documentation: http://localhost:${PORT}/api-docs
🌐 Environment: ${process.env.NODE_ENV || 'development'}
📡 WebSocket ready for real-time communication
🔌 Serial port monitoring for hardware controls
========================================
  `)

  // Initialize services after server starts
  await initializeServices()
})

export { app, io, /* serialPortService, */ webSocketService }

// Getter functions for services
export const getSerialPortService = (): SerialPortService | null =>
  serialPortService || null
export const setSerialPortService = (
  service: SerialPortService | null,
): void => {
  serialPortService = service as any
}
export const getWebSocketService = (): WebSocketService => webSocketService
export const getWTScoringService = (): WTScoringService => wtScoringService
