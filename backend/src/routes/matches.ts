import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Matches
 *   description: Gestión de combates
 */

// Schemas de validación
const CreateMatchSchema = z.object({
  tournamentId: z.number().positive(),
  categoryId: z.number().positive(),
  competitor1Id: z.number().positive().optional(),
  competitor2Id: z.number().positive().optional(),
  round: z.number().positive(),
  matchNumber: z.number().positive(),
  scheduledDate: z.string().optional(),
  notes: z.string().optional()
})

const UpdateMatchSchema = z.object({
  competitor1Id: z.number().positive().optional(),
  competitor2Id: z.number().positive().optional(),
  winnerId: z.number().positive().optional(),
  score1: z.number().min(0).optional(),
  score2: z.number().min(0).optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  scheduledDate: z.string().optional(),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  notes: z.string().optional(),
  matchData: z.object({}).passthrough().optional()
})

const MatchResultSchema = z.object({
  winnerId: z.number().positive(),
  score1: z.number().min(0),
  score2: z.number().min(0),
  matchData: z.object({
    rounds: z.array(z.object({
      score1: z.number(),
      score2: z.number(),
      duration: z.number(),
      penalties1: z.array(z.string()),
      penalties2: z.array(z.string())
    })),
    totalDuration: z.number(),
    endReason: z.string()
  }).optional()
})

// Obtener todos los combates con filtros
router.get('/', async (req: any, res: any) => {
  try {
    const {
      tournamentId,
      categoryId,
      competitorId,
      status,
      round,
      limit = '50',
      offset = '0'
    } = req.query

    const where: any = {}
    
    if (tournamentId) where.tournamentId = parseInt(tournamentId)
    if (categoryId) where.categoryId = parseInt(categoryId)
    if (status) where.status = status
    if (round) where.round = parseInt(round)
    if (competitorId) {
      const compId = parseInt(competitorId)
      where.OR = [
        { competitor1Id: compId },
        { competitor2Id: compId }
      ]
    }

    const [matches, total] = await Promise.all([
      prisma.match.findMany({
        where,
        include: {
          tournament: {
            select: { id: true, name: true }
          },
          category: {
            select: { id: true, name: true, style: true, gender: true }
          },
          competitor1: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              country: true,
              club: {
                select: { id: true, name: true }
              }
            }
          },
          competitor2: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              country: true,
              club: {
                select: { id: true, name: true }
              }
            }
          },
          winner: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy: [
          { categoryId: 'asc' },
          { round: 'desc' },
          { matchNumber: 'asc' }
        ],
        take: parseInt(limit),
        skip: parseInt(offset)
      }),
      prisma.match.count({ where })
    ])

    res.json({
      success: true,
      data: {
        matches,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    })
  } catch (error) {
    console.error('Error fetching matches:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Obtener un combate específico
router.get('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params

    const match = await prisma.match.findUnique({
      where: { id: parseInt(id) },
      include: {
        tournament: {
          select: { id: true, name: true, startDate: true, endDate: true }
        },
        category: {
          select: { 
            id: true, 
            name: true, 
            style: true, 
            gender: true,
            minAge: true,
            maxAge: true,
            minWeight: true,
            maxWeight: true
          }
        },
        competitor1: {
          include: {
            club: {
              select: { id: true, name: true }
            }
          }
        },
        competitor2: {
          include: {
            club: {
              select: { id: true, name: true }
            }
          }
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    res.json({
      success: true,
      data: match
    })
  } catch (error) {
    console.error('Error fetching match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Crear un nuevo combate
router.post('/', async (req: any, res: any) => {
  try {
    const validatedData = CreateMatchSchema.parse(req.body)

    // Verificar que el torneo existe
    const tournament = await prisma.tournament.findUnique({
      where: { id: validatedData.tournamentId }
    })

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Torneo no encontrado'
      })
    }

    // Verificar que la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: validatedData.categoryId }
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada'
      })
    }

    // Verificar competidores si se proporcionan
    if (validatedData.competitor1Id) {
      const competitor1 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor1Id }
      })
      if (!competitor1) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 1 no encontrado'
        })
      }
    }

    if (validatedData.competitor2Id) {
      const competitor2 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor2Id }
      })
      if (!competitor2) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 2 no encontrado'
        })
      }
    }

    const match = await prisma.match.create({
      data: {
        ...validatedData,
        scheduledDate: validatedData.scheduledDate ? new Date(validatedData.scheduledDate) : null,
        status: 'SCHEDULED'
      },
      include: {
        tournament: {
          select: { id: true, name: true }
        },
        category: {
          select: { id: true, name: true, style: true }
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        }
      }
    })

    res.status(201).json({
      success: true,
      message: 'Combate creado exitosamente',
      data: match
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors
      })
    }

    console.error('Error creating match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Actualizar un combate
router.put('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const validatedData = UpdateMatchSchema.parse(req.body)

    // Verificar que el combate existe
    const existingMatch = await prisma.match.findUnique({
      where: { id: parseInt(id) }
    })

    if (!existingMatch) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    // Verificar competidores si se proporcionan
    if (validatedData.competitor1Id) {
      const competitor1 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor1Id }
      })
      if (!competitor1) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 1 no encontrado'
        })
      }
    }

    if (validatedData.competitor2Id) {
      const competitor2 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor2Id }
      })
      if (!competitor2) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 2 no encontrado'
        })
      }
    }

    const updateData: any = { ...validatedData }
    
    // Convertir fechas string a Date objects
    if (validatedData.scheduledDate) {
      updateData.scheduledDate = new Date(validatedData.scheduledDate)
    }
    if (validatedData.startedAt) {
      updateData.startedAt = new Date(validatedData.startedAt)
    }
    if (validatedData.completedAt) {
      updateData.completedAt = new Date(validatedData.completedAt)
    }

    const match = await prisma.match.update({
      where: { id: parseInt(id) },
      data: updateData,
      include: {
        tournament: {
          select: { id: true, name: true }
        },
        category: {
          select: { id: true, name: true, style: true }
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    res.json({
      success: true,
      message: 'Combate actualizado exitosamente',
      data: match
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors
      })
    }

    console.error('Error updating match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Eliminar un combate
router.delete('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params

    // Verificar que el combate existe
    const existingMatch = await prisma.match.findUnique({
      where: { id: parseInt(id) }
    })

    if (!existingMatch) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    await prisma.match.delete({
      where: { id: parseInt(id) }
    })

    res.json({
      success: true,
      message: 'Combate eliminado exitosamente'
    })
  } catch (error) {
    console.error('Error deleting match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Iniciar un combate
router.post('/:id/start', async (req: any, res: any) => {
  try {
    const { id } = req.params

    const match = await prisma.match.findUnique({
      where: { id: parseInt(id) },
      include: {
        competitor1: true,
        competitor2: true
      }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    if (match.status !== 'SCHEDULED') {
      return res.status(400).json({
        success: false,
        message: 'El combate no está programado'
      })
    }

    if (!match.competitor1Id || !match.competitor2Id) {
      return res.status(400).json({
        success: false,
        message: 'Faltan competidores para iniciar el combate'
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id: parseInt(id) },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date()
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        }
      }
    })

    res.json({
      success: true,
      message: 'Combate iniciado exitosamente',
      data: updatedMatch
    })
  } catch (error) {
    console.error('Error starting match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Finalizar un combate con resultado
router.post('/:id/finish', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const validatedData = MatchResultSchema.parse(req.body)

    const match = await prisma.match.findUnique({
      where: { id: parseInt(id) }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    if (match.status !== 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'El combate no está en progreso'
      })
    }

    // Verificar que el ganador es uno de los competidores
    if (validatedData.winnerId !== match.competitor1Id && validatedData.winnerId !== match.competitor2Id) {
      return res.status(400).json({
        success: false,
        message: 'El ganador debe ser uno de los competidores del combate'
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id: parseInt(id) },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        winnerId: validatedData.winnerId,
        score1: validatedData.score1,
        score2: validatedData.score2,
        matchData: validatedData.matchData || {}
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    res.json({
      success: true,
      message: 'Combate finalizado exitosamente',
      data: updatedMatch
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors
      })
    }

    console.error('Error finishing match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Cancelar un combate
router.post('/:id/cancel', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const { reason } = req.body

    const match = await prisma.match.findUnique({
      where: { id: parseInt(id) }
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado'
      })
    }

    if (match.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'No se puede cancelar un combate completado'
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id: parseInt(id) },
      data: {
        status: 'CANCELLED',
        notes: reason ? `Cancelado: ${reason}` : 'Combate cancelado'
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } }
          }
        }
      }
    })

    res.json({
      success: true,
      message: 'Combate cancelado exitosamente',
      data: updatedMatch
    })
  } catch (error) {
    console.error('Error cancelling match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

// Obtener estadísticas de combates
router.get('/stats/summary', async (req: any, res: any) => {
  try {
    const { tournamentId, categoryId } = req.query

    const where: any = {}
    if (tournamentId) where.tournamentId = parseInt(tournamentId)
    if (categoryId) where.categoryId = parseInt(categoryId)

    const [
      total,
      scheduled,
      inProgress,
      completed,
      cancelled
    ] = await Promise.all([
      prisma.match.count({ where }),
      prisma.match.count({ where: { ...where, status: 'SCHEDULED' } }),
      prisma.match.count({ where: { ...where, status: 'IN_PROGRESS' } }),
      prisma.match.count({ where: { ...where, status: 'COMPLETED' } }),
      prisma.match.count({ where: { ...where, status: 'CANCELLED' } })
    ])

    res.json({
      success: true,
      data: {
        total,
        scheduled,
        inProgress,
        completed,
        cancelled
      }
    })
  } catch (error) {
    console.error('Error fetching match stats:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    })
  }
})

export default router
    message: `Match ${id} finished successfully`,
  })
})

// Obtener un combate específico
router.get('/:id', (req: any, res: any) => {
  const { id } = req.params

  // TODO: Implementar obtención de combate específico
  res.json({
    message: `Get match ${id}`,
    match: null, // Placeholder
  })
})

/**
 * @swagger
 * tags:
 *   name: Matches
 *   description: Gestión completa de combates de taekwondo
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Match:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: ID único del combate
 *         blueCompetitorId:
 *           type: integer
 *           description: ID del competidor azul
 *         redCompetitorId:
 *           type: integer
 *           description: ID del competidor rojo
 *         operatorUserId:
 *           type: integer
 *           description: ID del usuario operador
 *         status:
 *           type: string
 *           enum: [SCHEDULED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED]
 *           description: Estado del combate
 *         currentRound:
 *           type: integer
 *           description: Round actual
 *         numberOfRounds:
 *           type: integer
 *           description: Número total de rounds
 *         roundDuration:
 *           type: integer
 *           description: Duración de cada round en segundos
 *         timeRemaining:
 *           type: integer
 *           description: Tiempo restante del round actual
 *         blueScore:
 *           type: integer
 *           description: Puntuación del competidor azul
 *         redScore:
 *           type: integer
 *           description: Puntuación del competidor rojo
 *         bluePenalties:
 *           type: integer
 *           description: Penalizaciones del competidor azul
 *         redPenalties:
 *           type: integer
 *           description: Penalizaciones del competidor rojo
 *         scoringMode:
 *           type: string
 *           enum: [MANUAL, AUTOMATIC, SEMI_AUTOMATIC]
 *           description: Modo de puntuación
 *         deviceMode:
 *           type: string
 *           enum: [TRADITIONAL, ELECTRONIC, MIXED]
 *           description: Modo de dispositivo
 *         startTime:
 *           type: string
 *           format: date-time
 *           description: Hora de inicio
 *         endTime:
 *           type: string
 *           format: date-time
 *           description: Hora de finalización
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     MatchInput:
 *       type: object
 *       required:
 *         - blueCompetitorId
 *         - redCompetitorId
 *         - operatorUserId
 *         - roundDuration
 *         - numberOfRounds
 *       properties:
 *         blueCompetitorId:
 *           type: integer
 *           description: ID del competidor azul
 *         redCompetitorId:
 *           type: integer
 *           description: ID del competidor rojo
 *         operatorUserId:
 *           type: integer
 *           description: ID del usuario operador
 *         roundDuration:
 *           type: integer
 *           minimum: 30
 *           maximum: 300
 *           description: Duración de cada round en segundos
 *         numberOfRounds:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *           description: Número total de rounds
 *         scoringMode:
 *           type: string
 *           enum: [MANUAL, AUTOMATIC, SEMI_AUTOMATIC]
 *           default: AUTOMATIC
 *         deviceMode:
 *           type: string
 *           enum: [TRADITIONAL, ELECTRONIC, MIXED]
 *           default: ELECTRONIC
 */

// Esquemas de validación
const createMatchSchema = z
  .object({
    blueCompetitorId: z.number().int().positive(),
    redCompetitorId: z.number().int().positive(),
    operatorUserId: z.number().int().positive(),
    roundDuration: z.number().int().min(30).max(300),
    numberOfRounds: z.number().int().min(1).max(5),
    scoringMode: z
      .enum(['MANUAL', 'AUTOMATIC', 'SEMI_AUTOMATIC'])
      .default('AUTOMATIC'),
    deviceMode: z
      .enum(['TRADITIONAL', 'ELECTRONIC', 'MIXED'])
      .default('ELECTRONIC'),
  })
  .refine((data) => data.blueCompetitorId !== data.redCompetitorId, {
    message: 'Blue and red competitors must be different',
    path: ['redCompetitorId'],
  })

const updateMatchSchema = z.object({
  status: z
    .enum(['SCHEDULED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'CANCELLED'])
    .optional(),
  currentRound: z.number().int().min(1).optional(),
  timeRemaining: z.number().int().min(0).optional(),
  blueScore: z.number().int().min(0).optional(),
  redScore: z.number().int().min(0).optional(),
  bluePenalties: z.number().int().min(0).optional(),
  redPenalties: z.number().int().min(0).optional(),
})

/**
 * @swagger
 * /api/matches:
 *   get:
 *     summary: Obtener lista de combates
 *     tags: [Matches]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [SCHEDULED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED]
 *         description: Filtrar por estado del combate
 *       - in: query
 *         name: competitorId
 *         schema:
 *           type: integer
 *         description: ID del competidor (busca en ambos competidores)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Número de página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Elementos por página
 *     responses:
 *       200:
 *         description: Lista de combates obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 matches:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Match'
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 *       500:
 *         description: Error interno del servidor
 */
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 100)
    const status = req.query.status as string
    const competitorId = req.query.competitorId
      ? parseInt(req.query.competitorId as string)
      : undefined
    const skip = (page - 1) * limit

    const where: any = {}

    if (status) {
      where.status = status
    }

    if (competitorId) {
      where.OR = [
        { blueCompetitorId: competitorId },
        { redCompetitorId: competitorId },
      ]
    }

    const [matches, total] = await Promise.all([
      prisma.match.findMany({
        where,
        skip,
        take: limit,
        include: {
          blueCompetitor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              club: {
                select: {
                  name: true,
                },
              },
            },
          },
          redCompetitor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              club: {
                select: {
                  name: true,
                },
              },
            },
          },
          operator: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          // scores: {
          //   orderBy: { timestamp: 'desc' },
          //   take: 10,
          // },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.match.count({ where }),
    ])

    res.json({
      matches,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Error fetching matches:', error)
    res.status(500).json({
      error: 'Error fetching matches',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches:
 *   post:
 *     summary: Crear un nuevo combate
 *     tags: [Matches]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MatchInput'
 *     responses:
 *       201:
 *         description: Combate creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Match'
 *       400:
 *         description: Datos de entrada inválidos
 *       404:
 *         description: Competidor no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/', async (req, res) => {
  try {
    const validatedData = createMatchSchema.parse(req.body)

    // Verificar que los competidores existen
    const [blueCompetitor, redCompetitor, operator] = await Promise.all([
      prisma.competitor.findUnique({
        where: { id: validatedData.blueCompetitorId },
      }),
      prisma.competitor.findUnique({
        where: { id: validatedData.redCompetitorId },
      }),
      prisma.user.findUnique({ where: { id: validatedData.operatorUserId } }),
    ])

    if (!blueCompetitor) {
      return res.status(404).json({
        error: 'Blue competitor not found',
        message: `Competitor with ID ${validatedData.blueCompetitorId} not found`,
      })
    }

    if (!redCompetitor) {
      return res.status(404).json({
        error: 'Red competitor not found',
        message: `Competitor with ID ${validatedData.redCompetitorId} not found`,
      })
    }

    if (!operator) {
      return res.status(404).json({
        error: 'Operator not found',
        message: `User with ID ${validatedData.operatorUserId} not found`,
      })
    }

    // Crear el combate usando el servicio
    const matchState = await matchService.startMatch(validatedData)

    // Obtener el combate completo de la base de datos
    const match = await prisma.match.findUnique({
      where: { id: matchState.id },
      include: {
        blueCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
        redCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
        operatorUser: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    res.status(201).json(match)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors,
      })
    }

    console.error('Error creating match:', error)
    res.status(500).json({
      error: 'Error creating match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches/{id}:
 *   get:
 *     summary: Obtener un combate específico
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del combate
 *     responses:
 *       200:
 *         description: Combate encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Match'
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Match ID must be a number',
      })
    }

    const match = await prisma.match.findUnique({
      where: { id },
      include: {
        blueCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
            category: {
              select: {
                name: true,
                gender: true,
                minAge: true,
                maxAge: true,
              },
            },
          },
        },
        redCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
            category: {
              select: {
                name: true,
                gender: true,
                minAge: true,
                maxAge: true,
              },
            },
          },
        },
        operator: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        scores: {
          orderBy: { timestamp: 'desc' },
          include: {
            judge: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        roundResults: {
          orderBy: { roundNumber: 'asc' },
        },
      },
    })

    if (!match) {
      return res.status(404).json({
        error: 'Match not found',
        message: `Match with ID ${id} not found`,
      })
    }

    res.json(match)
  } catch (error) {
    console.error('Error fetching match:', error)
    res.status(500).json({
      error: 'Error fetching match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches/{id}:
 *   put:
 *     summary: Actualizar combate
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del combate
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [SCHEDULED, IN_PROGRESS, PAUSED, COMPLETED, CANCELLED]
 *               currentRound:
 *                 type: integer
 *                 minimum: 1
 *               timeRemaining:
 *                 type: integer
 *                 minimum: 0
 *               blueScore:
 *                 type: integer
 *                 minimum: 0
 *               redScore:
 *                 type: integer
 *                 minimum: 0
 *               bluePenalties:
 *                 type: integer
 *                 minimum: 0
 *               redPenalties:
 *                 type: integer
 *                 minimum: 0
 *     responses:
 *       200:
 *         description: Combate actualizado exitosamente
 *       400:
 *         description: Datos de entrada inválidos
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Match ID must be a number',
      })
    }

    const validatedData = updateMatchSchema.parse(req.body)

    const match = await prisma.match.update({
      where: { id },
      data: validatedData,
      include: {
        blueCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
        redCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                name: true,
              },
            },
          },
        },
        operatorUser: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    res.json(match)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.errors,
      })
    }

    if (error.code === 'P2025') {
      return res.status(404).json({
        error: 'Match not found',
        message: `Match with ID ${req.params.id} not found`,
      })
    }

    console.error('Error updating match:', error)
    res.status(500).json({
      error: 'Error updating match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches/{id}/start:
 *   post:
 *     summary: Iniciar combate
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del combate
 *     responses:
 *       200:
 *         description: Combate iniciado exitosamente
 *       404:
 *         description: Combate no encontrado
 *       400:
 *         description: El combate no puede ser iniciado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/:id/start', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Match ID must be a number',
      })
    }

    const match = await prisma.match.findUnique({
      where: { id },
    })

    if (!match) {
      return res.status(404).json({
        error: 'Match not found',
        message: `Match with ID ${id} not found`,
      })
    }

    if (match.status !== 'SCHEDULED') {
      return res.status(400).json({
        error: 'Cannot start match',
        message: `Match is currently ${match.status}`,
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id },
      data: {
        status: 'IN_PROGRESS',
        startTime: new Date(),
      },
      include: {
        blueCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        redCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    res.json(updatedMatch)
  } catch (error) {
    console.error('Error starting match:', error)
    res.status(500).json({
      error: 'Error starting match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches/{id}/pause:
 *   post:
 *     summary: Pausar combate
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del combate
 *     responses:
 *       200:
 *         description: Combate pausado exitosamente
 *       404:
 *         description: Combate no encontrado
 *       400:
 *         description: El combate no puede ser pausado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/:id/pause', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Match ID must be a number',
      })
    }

    const match = await prisma.match.findUnique({
      where: { id },
    })

    if (!match) {
      return res.status(404).json({
        error: 'Match not found',
        message: `Match with ID ${id} not found`,
      })
    }

    if (match.status !== 'IN_PROGRESS') {
      return res.status(400).json({
        error: 'Cannot pause match',
        message: `Match is currently ${match.status}`,
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id },
      data: {
        status: 'PAUSED',
      },
    })

    res.json(updatedMatch)
  } catch (error) {
    console.error('Error pausing match:', error)
    res.status(500).json({
      error: 'Error pausing match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/matches/{id}/complete:
 *   post:
 *     summary: Finalizar combate
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del combate
 *     responses:
 *       200:
 *         description: Combate finalizado exitosamente
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/:id/complete', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'Match ID must be a number',
      })
    }

    const updatedMatch = await prisma.match.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        endTime: new Date(),
      },
      include: {
        blueCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        redCompetitor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        scores: {
          orderBy: { timestamp: 'desc' },
        },
      },
    })

    res.json(updatedMatch)
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        error: 'Match not found',
        message: `Match with ID ${req.params.id} not found`,
      })
    }

    console.error('Error completing match:', error)
    res.status(500).json({
      error: 'Error completing match',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

export default router

// Finalizar combate
router.post('/:id/finish', (req: any, res: any) => {
  const { id } = req.params
  const { result } = req.body

  // TODO: Implementar finalización de combate
  res.json({
    message: `Match ${id} finished`,
    result,
  })
})

// Obtener eventos de un combate
router.get('/:id/events', (req: any, res: any) => {
  const { id } = req.params

  // TODO: Implementar obtención de eventos del combate
  res.json({
    message: `Get events for match ${id}`,
    events: [], // Placeholder
  })
})

// Agregar evento a un combate
router.post('/:id/events', (req: any, res: any) => {
  const { id } = req.params
  const event = req.body

  // TODO: Implementar agregado de evento
  res.json({
    message: `Event added to match ${id}`,
    event,
  })
})
