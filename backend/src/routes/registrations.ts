import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const router = Router()

/**
 * @swagger
 * tags:
 *   name: Registrations
 *   description: Gestión de registros de competidores en torneos
 */

// Función para crear bracket completo de eliminación directa simple
async function createCompleteEliminationBracket(
  tournamentId: number,
  categoryId: number,
  competitors: Array<{ id: number; firstName: string; lastName: string }>,
): Promise<number> {
  const participantCount = competitors.length

  if (participantCount < 2) {
    throw new Error(
      'Se necesitan al menos 2 competidores para crear un bracket',
    )
  }

  // Shuffle competitors para distribución aleatoria
  const shuffledCompetitors = [...competitors].sort(() => Math.random() - 0.5)

  let totalMatchesCreated = 0
  let currentMatchNumber = 1

  // Simular el torneo ronda por ronda
  let currentRoundParticipants = participantCount
  let round = 1

  // Lista para rastrear competidores por ronda (solo para primera ronda)
  let competitorsThisRound = [...shuffledCompetitors]

  while (currentRoundParticipants > 1) {
    // Calcular cuántos matches necesitamos en esta ronda
    const matchesInRound = Math.floor(currentRoundParticipants / 2)
    const byesThisRound = currentRoundParticipants % 2 // Si hay número impar, 1 bye

    console.log(
      `Ronda ${round}: ${currentRoundParticipants} participantes, ${matchesInRound} matches, ${byesThisRound} byes`,
    )

    const matches: Array<{
      tournamentId: number
      categoryId: number
      competitor1Id: number | null
      competitor2Id: number | null
      round: number
      matchNumber: number
      status: 'SCHEDULED'
    }> = []

    if (round === 1) {
      // Primera ronda: asignar competidores reales
      for (let i = 0; i < matchesInRound; i++) {
        const competitor1 = competitorsThisRound[i * 2]
        const competitor2 = competitorsThisRound[i * 2 + 1]

        matches.push({
          tournamentId,
          categoryId,
          competitor1Id: competitor1.id,
          competitor2Id: competitor2.id,
          round,
          matchNumber: currentMatchNumber++,
          status: 'SCHEDULED' as const,
        })
      }
    } else {
      // Rondas posteriores: matches vacíos que se llenarán automáticamente
      for (let i = 0; i < matchesInRound; i++) {
        matches.push({
          tournamentId,
          categoryId,
          competitor1Id: null,
          competitor2Id: null,
          round,
          matchNumber: currentMatchNumber++,
          status: 'SCHEDULED' as const,
        })
      }
    }

    // Crear los matches en la base de datos
    if (matches.length > 0) {
      await prisma.tournamentMatch.createMany({
        data: matches,
      })
      totalMatchesCreated += matches.length
    }

    // Calcular participantes para la siguiente ronda
    // Ganadores de los matches + los que reciben bye
    currentRoundParticipants = matchesInRound + byesThisRound
    round++
  }

  console.log(`Bracket creado: ${totalMatchesCreated} matches totales`)
  return totalMatchesCreated
}

const prisma = new PrismaClient()

// Validación con Zod
const registrationCreateSchema = z.object({
  competitorId: z.number().int().positive(),
  categoryId: z.number().int().positive(),
  tournamentId: z.number().int().positive(),
})

const registrationUpdateSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'REFUNDED']).optional(),
  notes: z.string().optional(),
})

/**
 * @swagger
 * tags:
 *   name: Registrations
 *   description: Gestión de inscripciones
 */

// GET /api/registrations - Obtener todas las inscripciones con filtros
router.get('/', async (req, res) => {
  try {
    const {
      tournamentId,
      categoryId,
      competitorId,
      status,
      page = '1',
      limit = '50',
    } = req.query

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}

    if (tournamentId) where.tournamentId = parseInt(tournamentId as string)
    if (categoryId) where.categoryId = parseInt(categoryId as string)
    if (competitorId) where.competitorId = parseInt(competitorId as string)
    if (status) where.status = status

    const [registrations, total] = await Promise.all([
      prisma.registration.findMany({
        where,
        include: {
          competitor: {
            include: {
              club: true,
            },
          },
          category: true,
          tournament: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.registration.count({ where }),
    ])

    res.json({
      success: true,
      data: {
        registrations,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    })
  } catch (error) {
    console.error('Error getting registrations:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// GET /api/registrations/:id - Obtener inscripción por ID
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: {
        competitor: {
          include: {
            club: true,
          },
        },
        category: true,
        tournament: true,
      },
    })

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Inscripción no encontrada',
      })
    }

    res.json({
      success: true,
      data: registration,
    })
  } catch (error) {
    console.error('Error getting registration:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// POST /api/registrations - Crear nueva inscripción
router.post('/', async (req, res) => {
  try {
    const validatedData = registrationCreateSchema.parse(req.body)

    // Verificar que no exista ya una inscripción para el mismo competidor en la misma categoría
    const existingRegistration = await prisma.registration.findFirst({
      where: {
        competitorId: validatedData.competitorId,
        categoryId: validatedData.categoryId,
        tournamentId: validatedData.tournamentId,
      },
    })

    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        message: 'El competidor ya está inscrito en esta categoría',
      })
    }

    // Verificar que el competidor cumple con los requisitos de la categoría
    const [competitor, category] = await Promise.all([
      prisma.competitor.findUnique({
        where: { id: validatedData.competitorId },
      }),
      prisma.category.findUnique({ where: { id: validatedData.categoryId } }),
    ])

    if (!competitor || !category) {
      return res.status(404).json({
        success: false,
        message: 'Competidor o categoría no encontrados',
      })
    }

    // Validar edad
    const age =
      new Date().getFullYear() - new Date(competitor.birthDate).getFullYear()
    if (age < category.minAge || age > category.maxAge) {
      return res.status(400).json({
        success: false,
        message: `La edad del competidor (${age}) no está dentro del rango de la categoría (${category.minAge}-${category.maxAge})`,
      })
    }

    // Validar peso
    if (
      competitor.weight < category.minWeight ||
      competitor.weight > category.maxWeight
    ) {
      return res.status(400).json({
        success: false,
        message: `El peso del competidor (${competitor.weight}kg) no está dentro del rango de la categoría (${category.minWeight}-${category.maxWeight}kg)`,
      })
    }

    // Validar género
    if (category.gender !== 'MIXED' && competitor.gender !== category.gender) {
      return res.status(400).json({
        success: false,
        message: `El género del competidor no coincide con la categoría`,
      })
    }

    // Verificar límite de participantes
    if (category.maxParticipants) {
      const currentRegistrations = await prisma.registration.count({
        where: {
          categoryId: validatedData.categoryId,
          status: { in: ['PENDING', 'APPROVED'] },
        },
      })

      if (currentRegistrations >= category.maxParticipants) {
        return res.status(400).json({
          success: false,
          message:
            'La categoría ha alcanzado el límite máximo de participantes',
        })
      }
    }

    const registration = await prisma.registration.create({
      data: {
        ...validatedData,
        status: 'PENDING',
        paymentStatus: 'PENDING',
      },
      include: {
        competitor: {
          include: {
            club: true,
          },
        },
        category: true,
        tournament: true,
      },
    })

    res.status(201).json({
      success: true,
      data: registration,
      message: 'Inscripción creada exitosamente',
    })
  } catch (error) {
    console.error('Error creating registration:', error)
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      debug: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// PUT /api/registrations/:id - Actualizar inscripción
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    const validatedData = registrationUpdateSchema.parse(req.body)

    const existingRegistration = await prisma.registration.findUnique({
      where: { id },
    })

    if (!existingRegistration) {
      return res.status(404).json({
        success: false,
        message: 'Inscripción no encontrada',
      })
    }

    const registration = await prisma.registration.update({
      where: { id },
      data: validatedData,
      include: {
        competitor: {
          include: {
            club: true,
          },
        },
        category: true,
        tournament: true,
      },
    })

    res.json({
      success: true,
      data: registration,
      message: 'Inscripción actualizada exitosamente',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    console.error('Error updating registration:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// DELETE /api/registrations/:id - Eliminar inscripción
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id)

    const existingRegistration = await prisma.registration.findUnique({
      where: { id },
    })

    if (!existingRegistration) {
      return res.status(404).json({
        success: false,
        message: 'Inscripción no encontrada',
      })
    }

    await prisma.registration.delete({
      where: { id },
    })

    res.json({
      success: true,
      message: 'Inscripción eliminada exitosamente',
    })
  } catch (error) {
    console.error('Error deleting registration:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// GET /api/registrations/category/:categoryId/competitors - Obtener competidores inscritos en una categoría
router.get('/category/:categoryId/competitors', async (req, res) => {
  try {
    const categoryId = parseInt(req.params.categoryId)

    const registrations = await prisma.registration.findMany({
      where: {
        categoryId,
        status: { in: ['PENDING', 'APPROVED'] },
      },
      include: {
        competitor: {
          include: {
            club: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    res.json({
      success: true,
      data: registrations,
    })
  } catch (error) {
    console.error('Error getting category competitors:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

// POST /api/registrations/tournament/:tournamentId/generate-brackets - Generar brackets para torneo
router.post('/tournament/:tournamentId/generate-brackets', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId)

    // Primero, limpiar matches existentes del torneo
    await prisma.tournamentMatch.deleteMany({
      where: { tournamentId },
    })

    // Obtener todas las categorías con inscripciones del torneo
    const categories = await prisma.category.findMany({
      where: {
        tournamentId,
        isActive: true,
      },
      include: {
        registrations: {
          where: {
            status: {
              in: ['PENDING', 'APPROVED'], // Incluir ambos estados
            },
          },
          include: {
            competitor: true,
          },
        },
      },
    })

    const categoriesWithBrackets: Array<{
      categoryId: number
      categoryName: string
      participantsCount: number
      matchesCreated: number
      status: string
    }> = []

    for (const category of categories) {
      if (category.registrations.length >= 2) {
        const competitors = category.registrations.map((r) => r.competitor)

        // Generar brackets de eliminación directa completo
        const shuffledCompetitors = [...competitors].sort(
          () => Math.random() - 0.5,
        ) // Shuffle
        const totalMatches = await createCompleteEliminationBracket(
          tournamentId,
          category.id,
          shuffledCompetitors,
        )

        categoriesWithBrackets.push({
          categoryId: category.id,
          categoryName: category.name,
          participantsCount: competitors.length,
          matchesCreated: totalMatches,
          status: 'brackets_ready',
        })
      }
    }

    if (categoriesWithBrackets.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          'No hay categorías con suficientes participantes para generar brackets (mínimo 2 por categoría)',
      })
    }

    const totalMatches = categoriesWithBrackets.reduce(
      (sum, cat) => sum + cat.matchesCreated,
      0,
    )

    res.json({
      success: true,
      message: `Brackets generados para ${categoriesWithBrackets.length} categorías con ${totalMatches} combates`,
      data: {
        categories: categoriesWithBrackets,
        tournamentId,
        totalMatches,
      },
    })
  } catch (error) {
    console.error('Error generating brackets:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

export default router
