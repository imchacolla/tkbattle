import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Gestión completa de categorías de taekwondo
 */

// Validation schemas
const createCategorySchema = z.object({
  tournamentId: z.number().int().positive(),
  name: z.string().min(1).max(200),
  minAge: z.number().int().min(0).max(100),
  maxAge: z.number().int().min(0).max(100),
  minWeight: z.number().positive(),
  maxWeight: z.number().positive(),
  gender: z.enum(['MALE', 'FEMALE', 'MIXED']),
  style: z.enum(['KYORUGI', 'POOMSAE', 'BREAKING']).default('KYORUGI'),
  belt: z.string().optional(),
  maxParticipants: z.number().int().positive().optional(),
  registrationFee: z.number().positive().optional(),
  isActive: z.boolean().default(true),
})

const updateCategorySchema = z.object({
  name: z.string().min(1).max(200).optional(),
  minAge: z.number().int().min(0).max(100).optional(),
  maxAge: z.number().int().min(0).max(100).optional(),
  minWeight: z.number().positive().optional(),
  maxWeight: z.number().positive().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'MIXED']).optional(),
  style: z.enum(['KYORUGI', 'POOMSAE', 'BREAKING']).optional(),
  belt: z.string().optional(),
  maxParticipants: z.number().int().positive().optional(),
  registrationFee: z.number().positive().optional(),
  isActive: z.boolean().optional(),
})

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Obtener todas las categorías
 *     description: Retorna todas las categorías con filtros opcionales y paginación
 *     tags: [Categories]
 *     parameters:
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
 *         description: Límite de resultados por página
 *       - in: query
 *         name: tournamentId
 *         schema:
 *           type: integer
 *         description: ID del torneo para filtrar
 *       - in: query
 *         name: style
 *         schema:
 *           type: string
 *           enum: [KYORUGI, POOMSAE, BREAKING]
 *         description: Estilo de categoría
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *         description: Género de la categoría
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Estado activo de la categoría
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Búsqueda por nombre de categoría
 *     responses:
 *       200:
 *         description: Lista de categorías obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     allOf:
 *                       - $ref: '#/components/schemas/Category'
 *                       - type: object
 *                         properties:
 *                           tournament:
 *                             $ref: '#/components/schemas/Tournament'
 *                           _count:
 *                             type: object
 *                             properties:
 *                               registrations:
 *                                 type: integer
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *     parameters:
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
 *         description: Elementos por página
 *       - in: query
 *         name: tournamentId
 *         schema:
 *           type: integer
 *         description: Filtrar por torneo
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *         description: Filtrar por género
 *       - in: query
 *         name: style
 *         schema:
 *           type: string
 *           enum: [KYORUGI, POOMSAE, BOTH]
 *         description: Filtrar por estilo
 *     responses:
 *       200:
 *         description: Lista de categorías obtenida exitosamente
 *       500:
 *         description: Error interno del servidor
 */
// Get all categories with pagination and filters
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100)
    const skip = (page - 1) * limit

    const { tournamentId, gender, style, isActive } = req.query

    const where: any = {}

    if (tournamentId) {
      where.tournamentId = parseInt(tournamentId as string)
    }

    if (gender) {
      where.gender = gender
    }

    if (style) {
      where.style = style
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true'
    }

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        include: {
          tournament: {
            select: {
              id: true,
              name: true,
              status: true,
            },
          },
          _count: {
            select: {
              competitors: true,
              registrations: true,
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
        skip,
        take: limit,
      }),
      prisma.category.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)

    res.json({
      success: true,
      data: {
        categories,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener categorías',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const category = await prisma.category.findUnique({
      where: { id: parseInt(id) },
      include: {
        tournament: true,
        competitors: true,
        registrations: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    })

    if (!category) {
      return res.status(404).json({ error: 'Category not found' })
    }

    return res.json(category)
  } catch (error) {
    return res.status(500).json({
      error: 'Error fetching category',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Crear nueva categoría
 *     tags: [Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tournamentId
 *               - name
 *               - minAge
 *               - maxAge
 *               - gender
 *             properties:
 *               tournamentId:
 *                 type: integer
 *               name:
 *                 type: string
 *               minAge:
 *                 type: integer
 *               maxAge:
 *                 type: integer
 *               minWeight:
 *                 type: string
 *               maxWeight:
 *                 type: string
 *               gender:
 *                 type: string
 *                 enum: [MALE, FEMALE, MIXED]
 *               style:
 *                 type: string
 *                 enum: [KYORUGI, POOMSAE, BOTH]
 *               belt:
 *                 type: string
 *               maxParticipants:
 *                 type: integer
 *               registrationFee:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Categoría creada exitosamente
 *       400:
 *         description: Datos de entrada inválidos
 *       500:
 *         description: Error interno del servidor
 */
// Create new category
router.post('/', async (req, res) => {
  try {
    const validatedData = createCategorySchema.parse(req.body)

    // Verificar que el torneo existe
    const tournament = await prisma.tournament.findUnique({
      where: { id: validatedData.tournamentId },
    })

    if (!tournament) {
      return res.status(400).json({
        success: false,
        message: 'El torneo especificado no existe',
      })
    }

    // Verificar que no exista una categoría con el mismo nombre en el torneo
    const existingCategory = await prisma.category.findFirst({
      where: {
        tournamentId: validatedData.tournamentId,
        name: validatedData.name,
      },
    })

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: 'Ya existe una categoría con ese nombre en este torneo',
      })
    }

    const category = await prisma.category.create({
      data: validatedData,
      include: {
        tournament: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            competitors: true,
            registrations: true,
          },
        },
      },
    })

    res.status(201).json({
      success: true,
      message: 'Categoría creada exitosamente',
      data: category,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear categoría',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     summary: Obtener categoría por ID
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría
 *     responses:
 *       200:
 *         description: Categoría obtenida exitosamente
 *       404:
 *         description: Categoría no encontrada
 *       500:
 *         description: Error interno del servidor
 */
// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const category = await prisma.category.findUnique({
      where: { id: parseInt(id) },
      include: {
        tournament: true,
        competitors: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            club: {
              select: {
                name: true,
                city: true,
              },
            },
          },
        },
        registrations: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            competitors: true,
            registrations: true,
          },
        },
      },
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      })
    }

    res.json({
      success: true,
      data: category,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener categoría',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     summary: Actualizar categoría
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               minAge:
 *                 type: integer
 *               maxAge:
 *                 type: integer
 *               minWeight:
 *                 type: string
 *               maxWeight:
 *                 type: string
 *               gender:
 *                 type: string
 *                 enum: [MALE, FEMALE, MIXED]
 *               style:
 *                 type: string
 *                 enum: [KYORUGI, POOMSAE, BOTH]
 *               belt:
 *                 type: string
 *               maxParticipants:
 *                 type: integer
 *               registrationFee:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Categoría actualizada exitosamente
 *       400:
 *         description: Datos de entrada inválidos
 *       404:
 *         description: Categoría no encontrada
 *       500:
 *         description: Error interno del servidor
 */
// Update category
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const validatedData = updateCategorySchema.parse(req.body)

    // Verificar que la categoría existe
    const existingCategory = await prisma.category.findUnique({
      where: { id: parseInt(id) },
    })

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      })
    }

    // Si se está cambiando el nombre, verificar que no exista otra con el mismo nombre en el torneo
    if (validatedData.name && validatedData.name !== existingCategory.name) {
      const duplicateCategory = await prisma.category.findFirst({
        where: {
          tournamentId: existingCategory.tournamentId,
          name: validatedData.name,
          id: { not: parseInt(id) },
        },
      })

      if (duplicateCategory) {
        return res.status(400).json({
          success: false,
          message: 'Ya existe una categoría con ese nombre en este torneo',
        })
      }
    }

    const updatedCategory = await prisma.category.update({
      where: { id: parseInt(id) },
      data: validatedData,
      include: {
        tournament: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            competitors: true,
            registrations: true,
          },
        },
      },
    })

    res.json({
      success: true,
      message: 'Categoría actualizada exitosamente',
      data: updatedCategory,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al actualizar categoría',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     summary: Eliminar categoría
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la categoría
 *     responses:
 *       200:
 *         description: Categoría eliminada exitosamente
 *       400:
 *         description: No se puede eliminar la categoría
 *       404:
 *         description: Categoría no encontrada
 *       500:
 *         description: Error interno del servidor
 */
// Delete category
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Verificar que la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: parseInt(id) },
      include: {
        _count: {
          select: {
            competitors: true,
            registrations: true,
          },
        },
      },
    })

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Categoría no encontrada',
      })
    }

    // Verificar que no tenga competidores o registraciones asociadas
    if (category._count.competitors > 0 || category._count.registrations > 0) {
      return res.status(400).json({
        success: false,
        message:
          'No se puede eliminar la categoría porque tiene competidores o registraciones asociadas',
      })
    }

    await prisma.category.delete({
      where: { id: parseInt(id) },
    })

    res.json({
      success: true,
      message: 'Categoría eliminada exitosamente',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor al eliminar categoría',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

export default router
