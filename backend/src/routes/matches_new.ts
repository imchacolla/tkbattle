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
  notes: z.string().optional(),
})

const UpdateMatchSchema = z.object({
  competitor1Id: z.number().positive().optional(),
  competitor2Id: z.number().positive().optional(),
  winnerId: z.number().positive().optional(),
  score1: z.number().min(0).optional(),
  score2: z.number().min(0).optional(),
  status: z
    .enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
    .optional(),
  scheduledDate: z.string().optional(),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  notes: z.string().optional(),
  matchData: z.object({}).passthrough().optional(),
})

const MatchResultSchema = z.object({
  winnerId: z.number().positive(),
  score1: z.number().min(0),
  score2: z.number().min(0),
  matchData: z
    .object({
      rounds: z.array(
        z.object({
          score1: z.number(),
          score2: z.number(),
          duration: z.number(),
          penalties1: z.array(z.string()),
          penalties2: z.array(z.string()),
        }),
      ),
      totalDuration: z.number(),
      endReason: z.string(),
    })
    .optional(),
})

// Función para avanzar bracket automáticamente
async function advanceBracket(completedMatch: any) {
  try {
    // Verificar si hay otros matches en la misma ronda de la misma categoría que aún no han terminado
    const sameRoundMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId: completedMatch.tournamentId,
        categoryId: completedMatch.categoryId,
        round: completedMatch.round,
        status: { not: 'COMPLETED' },
      },
    })

    // Si aún hay matches sin completar en esta ronda, no avanzar aún
    if (sameRoundMatches.length > 0) {
      return
    }

    // Todos los matches de esta ronda están completados, crear matches para la siguiente ronda
    const completedMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId: completedMatch.tournamentId,
        categoryId: completedMatch.categoryId,
        round: completedMatch.round,
        status: 'COMPLETED',
      },
      include: {
        winner: true,
      },
    })

    // Agrupar ganadores de a pares para crear matches de siguiente ronda
    const winners = completedMatches
      .filter((m) => m.winnerId !== null)
      .map((m) => m.winnerId!) // El ! indica que sabemos que no es null después del filter

    if (winners.length < 2) {
      // No hay suficientes ganadores para crear una siguiente ronda
      return
    }

    const nextRound = completedMatch.round + 1
    const nextRoundMatches: Array<{
      tournamentId: number
      categoryId: number
      competitor1Id: number
      competitor2Id: number
      round: number
      matchNumber: number
      status: 'SCHEDULED'
    }> = []

    // Crear matches de la siguiente ronda emparejando ganadores
    for (let i = 0; i < winners.length; i += 2) {
      if (i + 1 < winners.length) {
        nextRoundMatches.push({
          tournamentId: completedMatch.tournamentId,
          categoryId: completedMatch.categoryId,
          competitor1Id: winners[i],
          competitor2Id: winners[i + 1],
          round: nextRound,
          matchNumber: Math.floor(i / 2) + 1,
          status: 'SCHEDULED' as const,
        })
      }
    }

    // Crear los matches de la siguiente ronda en la base de datos
    if (nextRoundMatches.length > 0) {
      await prisma.tournamentMatch.createMany({
        data: nextRoundMatches,
      })
      console.log(
        `Creados ${nextRoundMatches.length} matches para la ronda ${nextRound}`,
      )
    }
  } catch (error) {
    console.error('Error advancing bracket:', error)
    // No lanzar error para no afectar la finalización del match
  }
}

// Ruta específica para obtener combates de un torneo
/**
 * @swagger
 * /api/tournament-matches/{tournamentId}/matches:
 *   get:
 *     summary: Obtiene todos los combates de un torneo
 *     description: Retorna todos los combates organizados por categoría para un torneo específico
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: tournamentId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del torneo
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Filtrar por categoría específica
 *     responses:
 *       200:
 *         description: Combates obtenidos exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   additionalProperties:
 *                     type: array
 *                     items:
 *                       $ref: '#/components/schemas/TournamentMatch'
 *       404:
 *         description: Torneo no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get('/:tournamentId/matches', async (req: any, res: any) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId)
    const { categoryId, round, status } = req.query

    if (isNaN(tournamentId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de torneo inválido',
      })
    }

    const where: any = { tournamentId }

    if (categoryId) where.categoryId = parseInt(categoryId as string)
    if (round) where.round = parseInt(round as string)
    if (status) where.status = status

    const matches = await prisma.tournamentMatch.findMany({
      where,
      include: {
        tournament: {
          select: { id: true, name: true },
        },
        category: {
          select: {
            id: true,
            name: true,
            gender: true,
            minAge: true,
            maxAge: true,
          },
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { name: true } },
          },
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: [{ round: 'asc' }, { matchNumber: 'asc' }],
    })

    res.json({
      success: true,
      data: matches,
    })
  } catch (error) {
    console.error('Error obteniendo combates del torneo:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// Crear un nuevo combate de torneo
/**
 * @swagger
 * /api/tournament-matches/{id}/end:
 *   post:
 *     summary: Finaliza un combate
 *     description: Cambia el estado del combate a 'finished' y registra el resultado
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
 *               winnerId:
 *                 type: integer
 *                 description: ID del competidor ganador
 *               result:
 *                 type: string
 *                 enum: [decision, ko, technical]
 *                 description: Tipo de resultado del combate
 *               finalScoreRed:
 *                 type: integer
 *                 description: Puntuación final del competidor rojo
 *               finalScoreBlue:
 *                 type: integer
 *                 description: Puntuación final del competidor azul
 *             required:
 *               - winnerId
 *               - result
 *     responses:
 *       200:
 *         description: Combate finalizado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/TournamentMatch'
 *       400:
 *         description: Datos inválidos o combate no puede ser finalizado
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
/**
 * @swagger
 * /api/tournament-matches/{id}/score:
 *   post:
 *     summary: Actualiza el puntaje de un combate
 *     description: Incrementa el puntaje de un competidor en el combate activo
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
 *               competitor:
 *                 type: string
 *                 enum: [red, blue]
 *                 description: Competidor que recibe el punto
 *               points:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 description: Cantidad de puntos a agregar
 *               technique:
 *                 type: string
 *                 description: Técnica utilizada
 *             required:
 *               - competitor
 *               - points
 *     responses:
 *       200:
 *         description: Puntaje actualizado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     redScore:
 *                       type: integer
 *                     blueScore:
 *                       type: integer
 *                     matchId:
 *                       type: integer
 *       400:
 *         description: Datos inválidos o combate no activo
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/:id/score', async (req: any, res: any) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId)

    if (isNaN(tournamentId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de torneo inválido',
      })
    }

    const validatedData = CreateMatchSchema.parse({
      ...req.body,
      tournamentId,
    })

    const match = await prisma.tournamentMatch.create({
      data: {
        tournamentId: validatedData.tournamentId,
        categoryId: validatedData.categoryId,
        competitor1Id: validatedData.competitor1Id,
        competitor2Id: validatedData.competitor2Id,
        round: validatedData.round,
        matchNumber: validatedData.matchNumber,
        scheduledDate: validatedData.scheduledDate
          ? new Date(validatedData.scheduledDate)
          : null,
        notes: validatedData.notes,
        status: 'SCHEDULED',
      },
      include: {
        tournament: {
          select: { id: true, name: true },
        },
        category: {
          select: { id: true, name: true, gender: true },
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { name: true } },
          },
        },
      },
    })

    res.status(201).json({
      success: true,
      data: match,
    })
  } catch (error) {
    console.error('Error creando combate de torneo:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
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
      offset = '0',
    } = req.query

    const where: any = {}

    if (tournamentId) where.tournamentId = parseInt(tournamentId)
    if (categoryId) where.categoryId = parseInt(categoryId)
    if (status) where.status = status
    if (round) where.round = parseInt(round)
    if (competitorId) {
      const compId = parseInt(competitorId)
      where.OR = [{ competitor1Id: compId }, { competitor2Id: compId }]
    }

    const [matches, total] = await Promise.all([
      prisma.tournamentMatch.findMany({
        where,
        include: {
          tournament: {
            select: { id: true, name: true },
          },
          category: {
            select: { id: true, name: true, style: true, gender: true },
          },
          competitor1: {
            select: {
              id: true,
              firstName: true,
              lastName: true,

              club: {
                select: { id: true, name: true },
              },
            },
          },
          competitor2: {
            select: {
              id: true,
              firstName: true,
              lastName: true,

              club: {
                select: { id: true, name: true },
              },
            },
          },
          winner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: [
          { categoryId: 'asc' },
          { round: 'desc' },
          { matchNumber: 'asc' },
        ],
        take: parseInt(limit),
        skip: parseInt(offset),
      }),
      prisma.tournamentMatch.count({ where }),
    ])

    res.json({
      success: true,
      data: {
        matches,
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    })
  } catch (error) {
    console.error('Error fetching matches:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Obtener un combate específico
/**
 * @swagger
 * /api/tournament-matches/{id}:
 *   get:
 *     summary: Obtiene un combate específico
 *     description: Retorna los detalles completos de un combate incluyendo competidores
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
 *         description: Combate obtenido exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/TournamentMatch'
 *                     - type: object
 *                       properties:
 *                         redCompetitor:
 *                           $ref: '#/components/schemas/Competitor'
 *                         blueCompetitor:
 *                           $ref: '#/components/schemas/Competitor'
 *                         tournament:
 *                           $ref: '#/components/schemas/Tournament'
 *                         category:
 *                           $ref: '#/components/schemas/Category'
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
      include: {
        tournament: {
          select: { id: true, name: true, startDate: true, endDate: true },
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
            maxWeight: true,
          },
        },
        competitor1: {
          include: {
            club: {
              select: { id: true, name: true },
            },
          },
        },
        competitor2: {
          include: {
            club: {
              select: { id: true, name: true },
            },
          },
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    res.json({
      success: true,
      data: match,
    })
  } catch (error) {
    console.error('Error fetching match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Crear un nuevo combate
router.post('/', async (req: any, res: any) => {
  try {
    const validatedData = CreateMatchSchema.parse(req.body)

    // Verificar que el torneo existe
    const tournament = await prisma.tournament.findUnique({
      where: { id: validatedData.tournamentId },
    })

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Torneo no encontrado',
      })
    }

    // Verificar que la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: validatedData.categoryId },
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      })
    }

    // Verificar competidores si se proporcionan
    if (validatedData.competitor1Id) {
      const competitor1 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor1Id },
      })
      if (!competitor1) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 1 no encontrado',
        })
      }
    }

    if (validatedData.competitor2Id) {
      const competitor2 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor2Id },
      })
      if (!competitor2) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 2 no encontrado',
        })
      }
    }

    const match = await prisma.tournamentMatch.create({
      data: {
        ...validatedData,
        scheduledDate: validatedData.scheduledDate
          ? new Date(validatedData.scheduledDate)
          : null,
        status: 'SCHEDULED',
      },
      include: {
        tournament: {
          select: { id: true, name: true },
        },
        category: {
          select: { id: true, name: true, style: true },
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
      },
    })

    res.status(201).json({
      success: true,
      message: 'Combate creado exitosamente',
      data: match,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors,
      })
    }

    console.error('Error creating match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Actualizar un combate
router.put('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const validatedData = UpdateMatchSchema.parse(req.body)

    // Verificar que el combate existe
    const existingMatch = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existingMatch) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    // Verificar competidores si se proporcionan
    if (validatedData.competitor1Id) {
      const competitor1 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor1Id },
      })
      if (!competitor1) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 1 no encontrado',
        })
      }
    }

    if (validatedData.competitor2Id) {
      const competitor2 = await prisma.competitor.findUnique({
        where: { id: validatedData.competitor2Id },
      })
      if (!competitor2) {
        return res.status(404).json({
          success: false,
          message: 'Competidor 2 no encontrado',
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

    const match = await prisma.tournamentMatch.update({
      where: { id: parseInt(id) },
      data: updateData,
      include: {
        tournament: {
          select: { id: true, name: true },
        },
        category: {
          select: { id: true, name: true, style: true },
        },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    res.json({
      success: true,
      message: 'Combate actualizado exitosamente',
      data: match,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors,
      })
    }

    console.error('Error updating match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Eliminar un combate
router.delete('/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params

    // Verificar que el combate existe
    const existingMatch = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existingMatch) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    await prisma.tournamentMatch.delete({
      where: { id: parseInt(id) },
    })

    res.json({
      success: true,
      message: 'Combate eliminado exitosamente',
    })
  } catch (error) {
    console.error('Error deleting match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Iniciar un combate
/**
 * @swagger
 * /api/tournament-matches/{id}/start:
 *   post:
 *     summary: Inicia un combate
 *     description: Cambia el estado del combate a 'in_progress' e inicia el cronómetro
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/TournamentMatch'
 *       400:
 *         description: Combate no puede ser iniciado (estado inválido)
 *       404:
 *         description: Combate no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.post('/:id/start', async (req: any, res: any) => {
  try {
    const { id } = req.params

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
      include: {
        competitor1: true,
        competitor2: true,
      },
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    if (match.status !== 'SCHEDULED') {
      return res.status(400).json({
        success: false,
        message: 'El combate no está programado',
      })
    }

    if (!match.competitor1Id || !match.competitor2Id) {
      return res.status(400).json({
        success: false,
        message: 'Faltan competidores para iniciar el combate',
      })
    }

    const updatedMatch = await prisma.tournamentMatch.update({
      where: { id: parseInt(id) },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date(),
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
      },
    })

    res.json({
      success: true,
      message: 'Combate iniciado exitosamente',
      data: updatedMatch,
    })
  } catch (error) {
    console.error('Error starting match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Finalizar un combate con resultado
router.post('/:id/finish', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const validatedData = MatchResultSchema.parse(req.body)

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    if (match.status !== 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'El combate no está en progreso',
      })
    }

    // Verificar que el ganador es uno de los competidores
    if (
      validatedData.winnerId !== match.competitor1Id &&
      validatedData.winnerId !== match.competitor2Id
    ) {
      return res.status(400).json({
        success: false,
        message: 'El ganador debe ser uno de los competidores del combate',
      })
    }

    const updatedMatch = await prisma.tournamentMatch.update({
      where: { id: parseInt(id) },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        winnerId: validatedData.winnerId,
        score1: validatedData.score1,
        score2: validatedData.score2,
        matchData: validatedData.matchData || {},
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        winner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    // Lógica para avanzar bracket automáticamente
    await advanceBracket(updatedMatch)

    res.json({
      success: true,
      message: 'Combate finalizado exitosamente',
      data: updatedMatch,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors,
      })
    }

    console.error('Error finishing match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

// Cancelar un combate
router.post('/:id/cancel', async (req: any, res: any) => {
  try {
    const { id } = req.params
    const { reason } = req.body

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: parseInt(id) },
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    if (match.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'No se puede cancelar un combate completado',
      })
    }

    const updatedMatch = await prisma.tournamentMatch.update({
      where: { id: parseInt(id) },
      data: {
        status: 'CANCELLED',
        notes: reason ? `Cancelado: ${reason}` : 'Combate cancelado',
      },
      include: {
        tournament: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, style: true } },
        competitor1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
        competitor2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: { select: { id: true, name: true } },
          },
        },
      },
    })

    res.json({
      success: true,
      message: 'Combate cancelado exitosamente',
      data: updatedMatch,
    })
  } catch (error) {
    console.error('Error cancelling match:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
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
      cancelled,
    ] = await Promise.all([
      prisma.tournamentMatch.count({ where }),
      prisma.tournamentMatch.count({
        where: { ...where, status: 'SCHEDULED' },
      }),
      prisma.tournamentMatch.count({
        where: { ...where, status: 'IN_PROGRESS' },
      }),
      prisma.tournamentMatch.count({
        where: { ...where, status: 'COMPLETED' },
      }),
      prisma.tournamentMatch.count({
        where: { ...where, status: 'CANCELLED' },
      }),
    ])

    res.json({
      success: true,
      data: {
        total,
        scheduled,
        inProgress,
        completed,
        cancelled,
      },
    })
  } catch (error) {
    console.error('Error fetching match stats:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido',
    })
  }
})

export default router
