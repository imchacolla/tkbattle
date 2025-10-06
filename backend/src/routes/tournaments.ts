import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Tournaments
 *   description: Gestión completa de torneos de taekwondo
 */

// Validation schemas
const createTournamentSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  venue: z.string().min(1).max(200),
  address: z.string().max(300).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  organizerId: z.number().int().positive(),
  maxParticipants: z.number().int().positive().optional(),
  registrationFee: z.number().positive().optional(),
  registrationDeadline: z.string().datetime().optional(),
  rules: z.string().max(2000).optional(),
  prizes: z.string().max(1000).optional(),
  isPublic: z.boolean().default(true),
  livestreamUrl: z.string().url().optional(),
})

const updateTournamentSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  venue: z.string().min(1).max(200).optional(),
  address: z.string().max(300).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  organizerId: z.number().int().positive().optional(),
  maxParticipants: z.number().int().positive().optional(),
  registrationFee: z.number().positive().optional(),
  registrationDeadline: z.string().datetime().optional(),
  rules: z.string().max(2000).optional(),
  prizes: z.string().max(1000).optional(),
  isPublic: z.boolean().optional(),
  livestreamUrl: z.string().url().optional(),
  status: z
    .enum([
      'DRAFT',
      'OPEN_REGISTRATION',
      'REGISTRATION_CLOSED',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
    ])
    .optional(),
})

/**
 * @swagger
 * /api/tournaments:
 *   get:
 *     summary: Obtener todos los torneos
 *     tags: [Tournaments]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, OPEN_REGISTRATION, REGISTRATION_CLOSED, IN_PROGRESS, COMPLETED, CANCELLED]
 *         description: Filtrar por estado del torneo
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *         description: Filtrar por ciudad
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
 *           default: 20
 *         description: Cantidad de resultados por página
 *     responses:
 *       200:
 *         description: Lista de torneos obtenida exitosamente
 */
/**
 * @swagger
 * /api/tournaments:
 *   get:
 *     summary: Obtiene lista de torneos
 *     description: Retorna todos los torneos con filtros opcionales y paginación
 *     tags: [Tournaments]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Número de página para paginación
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Número de resultados por página
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, ONGOING, COMPLETED, CANCELLED]
 *         description: Filtrar por estado del torneo
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Búsqueda por nombre o descripción
 *     responses:
 *       200:
 *         description: Lista de torneos obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Tournament'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: integer }
 *                     limit: { type: integer }
 *                     total: { type: integer }
 *                     totalPages: { type: integer }
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', async (req, res) => {
  try {
    const { status, city, page = '1', limit = '20' } = req.query

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    const where: any = {}
    if (status) where.status = status
    if (city) where.city = { contains: city as string, mode: 'insensitive' }

    const [tournaments, total] = await Promise.all([
      prisma.tournament.findMany({
        where,
        include: {
          organizer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          _count: {
            select: {
              categories: true,
              registrations: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.tournament.count({ where }),
    ])

    res.json({
      success: true,
      data: {
        tournaments,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    })
  } catch (error) {
    console.error('Error fetching tournaments:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener torneos',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/tournaments/{id}:
 *   get:
 *     summary: Obtener un torneo por ID
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del torneo
 *     responses:
 *       200:
 *         description: Torneo obtenido exitosamente
 *       404:
 *         description: Torneo no encontrado
 */
/**
 * @swagger
 * /api/tournaments/{id}:
 *   get:
 *     summary: Obtiene un torneo específico
 *     description: Retorna los detalles completos de un torneo incluyendo categorías y registraciones
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID único del torneo
 *     responses:
 *       200:
 *         description: Torneo obtenido exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/Tournament'
 *                     - type: object
 *                       properties:
 *                         categories:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Category'
 *                         _count:
 *                           type: object
 *                           properties:
 *                             registrations: { type: integer }
 *       404:
 *         description: Torneo no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const tournament = await prisma.tournament.findUnique({
      where: { id: parseInt(id) },
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        categories: {
          include: {
            _count: {
              select: {
                competitors: true,
                registrations: true,
              },
            },
          },
        },
        registrations: {
          include: {
            competitor: {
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
            category: {
              select: {
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            categories: true,
            registrations: true,
          },
        },
      },
    })

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Torneo no encontrado',
      })
    }

    res.json({
      success: true,
      data: tournament,
    })
  } catch (error) {
    console.error('Error fetching tournament:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener torneo',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Crear un nuevo torneo
 *     tags: [Tournaments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - startDate
 *               - venue
 *               - organizerId
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Campeonato Nacional 2025"
 *               description:
 *                 type: string
 *                 example: "Torneo nacional de taekwondo"
 *               startDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-06-15T09:00:00.000Z"
 *               endDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-06-17T18:00:00.000Z"
 *               venue:
 *                 type: string
 *                 example: "Polideportivo Nacional"
 *               address:
 *                 type: string
 *                 example: "Av. Principal 123"
 *               city:
 *                 type: string
 *                 example: "Lima"
 *               country:
 *                 type: string
 *                 example: "Perú"
 *               organizerId:
 *                 type: integer
 *                 example: 1
 *               maxParticipants:
 *                 type: integer
 *                 example: 200
 *               registrationFee:
 *                 type: number
 *                 example: 50.00
 *               registrationDeadline:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-06-01T23:59:59.000Z"
 *               rules:
 *                 type: string
 *                 example: "Reglas WT aplicables"
 *               prizes:
 *                 type: string
 *                 example: "Trofeos y medallas"
 *               isPublic:
 *                 type: boolean
 *                 example: true
 *               livestreamUrl:
 *                 type: string
 *                 example: "https://youtube.com/watch?v=..."
 *     responses:
 *       201:
 *         description: Torneo creado exitosamente
 *       400:
 *         description: Datos de entrada inválidos
 */
/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Crea un nuevo torneo
 *     description: Crea un nuevo torneo con la información proporcionada
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - startDate
 *               - venue
 *               - organizerId
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *                 example: "Campeonato Nacional de Taekwondo 2024"
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Campeonato nacional con participación de todas las regiones"
 *               startDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2024-06-15T09:00:00Z"
 *               endDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2024-06-17T18:00:00Z"
 *               venue:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *                 example: "Polideportivo Nacional"
 *               address:
 *                 type: string
 *                 maxLength: 300
 *                 example: "Av. Principal 123, Ciudad"
 *               city:
 *                 type: string
 *                 maxLength: 100
 *                 example: "Lima"
 *               country:
 *                 type: string
 *                 maxLength: 100
 *                 example: "Perú"
 *               organizerId:
 *                 type: integer
 *                 example: 1
 *               maxParticipants:
 *                 type: integer
 *                 minimum: 1
 *                 example: 500
 *               registrationFee:
 *                 type: number
 *                 minimum: 0
 *                 example: 50.00
 *               registrationDeadline:
 *                 type: string
 *                 format: date-time
 *                 example: "2024-06-01T23:59:59Z"
 *               rules:
 *                 type: string
 *                 maxLength: 2000
 *                 example: "Reglamento WT oficial"
 *               prizes:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Medallas y trofeos para los primeros 3 lugares"
 *               isPublic:
 *                 type: boolean
 *                 default: true
 *               livestreamUrl:
 *                 type: string
 *                 format: uri
 *                 example: "https://youtube.com/live/example"
 *     responses:
 *       201:
 *         description: Torneo creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Torneo creado exitosamente"
 *                 data:
 *                   $ref: '#/components/schemas/Tournament'
 *       400:
 *         description: Datos de entrada inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: No autorizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', async (req, res) => {
  try {
    const validatedData = createTournamentSchema.parse(req.body)

    // Verificar que el organizador existe
    const organizer = await prisma.user.findUnique({
      where: { id: validatedData.organizerId },
    })

    if (!organizer) {
      return res.status(400).json({
        success: false,
        message: 'Organizador no encontrado',
      })
    }

    const tournament = await prisma.tournament.create({
      data: {
        ...validatedData,
        startDate: new Date(validatedData.startDate),
        endDate: validatedData.endDate
          ? new Date(validatedData.endDate)
          : undefined,
        registrationDeadline: validatedData.registrationDeadline
          ? new Date(validatedData.registrationDeadline)
          : undefined,
      },
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    res.status(201).json({
      success: true,
      message: 'Torneo creado exitosamente',
      data: tournament,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }
    console.error('Error creating tournament:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear torneo',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/tournaments/{id}:
 *   put:
 *     summary: Actualizar un torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del torneo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               venue:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               country:
 *                 type: string
 *               organizerId:
 *                 type: integer
 *               maxParticipants:
 *                 type: integer
 *               registrationFee:
 *                 type: number
 *               registrationDeadline:
 *                 type: string
 *                 format: date-time
 *               rules:
 *                 type: string
 *               prizes:
 *                 type: string
 *               isPublic:
 *                 type: boolean
 *               livestreamUrl:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [DRAFT, OPEN_REGISTRATION, REGISTRATION_CLOSED, IN_PROGRESS, COMPLETED, CANCELLED]
 *     responses:
 *       200:
 *         description: Torneo actualizado exitosamente
 *       404:
 *         description: Torneo no encontrado
 *       400:
 *         description: Datos de entrada inválidos
 */
/**
 * @swagger
 * /api/tournaments/{id}:
 *   put:
 *     summary: Actualiza un torneo existente
 *     description: Actualiza la información de un torneo específico
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID único del torneo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               venue:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *               address:
 *                 type: string
 *                 maxLength: 300
 *               city:
 *                 type: string
 *                 maxLength: 100
 *               country:
 *                 type: string
 *                 maxLength: 100
 *               organizerId:
 *                 type: integer
 *               maxParticipants:
 *                 type: integer
 *                 minimum: 1
 *               registrationFee:
 *                 type: number
 *                 minimum: 0
 *               registrationDeadline:
 *                 type: string
 *                 format: date-time
 *               rules:
 *                 type: string
 *                 maxLength: 2000
 *               prizes:
 *                 type: string
 *                 maxLength: 1000
 *               isPublic:
 *                 type: boolean
 *               livestreamUrl:
 *                 type: string
 *                 format: uri
 *     responses:
 *       200:
 *         description: Torneo actualizado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Torneo actualizado exitosamente"
 *                 data:
 *                   $ref: '#/components/schemas/Tournament'
 *       400:
 *         description: Datos de entrada inválidos
 *       401:
 *         description: No autorizado
 *       404:
 *         description: Torneo no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const validatedData = updateTournamentSchema.parse(req.body)

    // Verificar que el torneo existe
    const existingTournament = await prisma.tournament.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existingTournament) {
      return res.status(404).json({
        success: false,
        message: 'Torneo no encontrado',
      })
    }

    // Si se actualiza el organizerId, verificar que existe
    if (validatedData.organizerId) {
      const organizer = await prisma.user.findUnique({
        where: { id: validatedData.organizerId },
      })

      if (!organizer) {
        return res.status(400).json({
          success: false,
          message: 'Organizador no encontrado',
        })
      }
    }

    const updateData: any = { ...validatedData }
    if (validatedData.startDate)
      updateData.startDate = new Date(validatedData.startDate)
    if (validatedData.endDate)
      updateData.endDate = new Date(validatedData.endDate)
    if (validatedData.registrationDeadline) {
      updateData.registrationDeadline = new Date(
        validatedData.registrationDeadline,
      )
    }

    const tournament = await prisma.tournament.update({
      where: { id: parseInt(id) },
      data: updateData,
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: {
          select: {
            categories: true,
            registrations: true,
          },
        },
      },
    })

    res.json({
      success: true,
      message: 'Torneo actualizado exitosamente',
      data: tournament,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }
    console.error('Error updating tournament:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al actualizar torneo',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/tournaments/{id}:
 *   delete:
 *     summary: Eliminar un torneo
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del torneo
 *     responses:
 *       200:
 *         description: Torneo eliminado exitosamente
 *       404:
 *         description: Torneo no encontrado
 *       400:
 *         description: No se puede eliminar el torneo (tiene dependencias)
 */
/**
 * @swagger
 * /api/tournaments/{id}:
 *   delete:
 *     summary: Elimina un torneo
 *     description: Elimina permanentemente un torneo y todas sus relaciones
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID único del torneo
 *     responses:
 *       200:
 *         description: Torneo eliminado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Torneo eliminado exitosamente"
 *       401:
 *         description: No autorizado
 *       404:
 *         description: Torneo no encontrado
 *       409:
 *         description: No se puede eliminar por dependencias existentes
 *       500:
 *         description: Error interno del servidor
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Verificar que el torneo existe
    const existingTournament = await prisma.tournament.findUnique({
      where: { id: parseInt(id) },
      include: {
        _count: {
          select: {
            categories: true,
            registrations: true,
          },
        },
      },
    })

    if (!existingTournament) {
      return res.status(404).json({
        success: false,
        message: 'Torneo no encontrado',
      })
    }

    // Verificar si el torneo tiene dependencias
    if (
      existingTournament._count.categories > 0 ||
      existingTournament._count.registrations > 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          'No se puede eliminar el torneo porque tiene categorías o registraciones asociadas',
      })
    }

    await prisma.tournament.delete({
      where: { id: parseInt(id) },
    })

    res.json({
      success: true,
      message: 'Torneo eliminado exitosamente',
    })
  } catch (error) {
    console.error('Error deleting tournament:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al eliminar torneo',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

export default router
