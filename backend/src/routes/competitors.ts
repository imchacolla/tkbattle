import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Competitors
 *   description: Gestión completa de competidores de taekwondo
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Competitor:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: ID único del competidor
 *         userId:
 *           type: integer
 *           description: ID del usuario asociado
 *         clubId:
 *           type: integer
 *           description: ID del club al que pertenece
 *         categoryId:
 *           type: integer
 *           description: ID de la categoría en la que compite
 *         firstName:
 *           type: string
 *           description: Nombre del competidor
 *           example: "Carlos"
 *         lastName:
 *           type: string
 *           description: Apellido del competidor
 *           example: "Mendoza"
 *         gender:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *           description: Género del competidor
 *           example: "MALE"
 *         birthDate:
 *           type: string
 *           format: date-time
 *           description: Fecha de nacimiento
 *           example: "2000-05-15T00:00:00.000Z"
 *         weight:
 *           type: number
 *           format: decimal
 *           description: Peso en kilogramos
 *           example: 75.5
 *         height:
 *           type: number
 *           format: decimal
 *           description: Altura en centímetros
 *           example: 180.0
 *         belt:
 *           type: string
 *           description: Grado o cinturón actual
 *           example: "1° DAN"
 *         yearsPractice:
 *           type: integer
 *           description: Años de práctica
 *           example: 8
 *         bloodType:
 *           type: string
 *           description: Tipo de sangre
 *           example: "O+"
 *         emergencyContact:
 *           type: string
 *           description: Contacto de emergencia
 *           example: "María Mendoza"
 *         emergencyPhone:
 *           type: string
 *           description: Teléfono de emergencia
 *           example: "+1234567890"
 *         medicalNotes:
 *           type: string
 *           description: Notas médicas importantes
 *           example: "Alérgico a penicilina"
 *         photoUrl:
 *           type: string
 *           description: URL de la foto del competidor
 *         isActive:
 *           type: boolean
 *           description: Estado activo del competidor
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de creación
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de última actualización
 *         user:
 *           type: object
 *           description: Información del usuario asociado
 *         club:
 *           type: object
 *           description: Información del club
 *         category:
 *           type: object
 *           description: Información de la categoría
 *
 *     CreateCompetitorRequest:
 *       type: object
 *       required:
 *         - userId
 *         - clubId
 *         - categoryId
 *         - firstName
 *         - lastName
 *         - gender
 *         - birthDate
 *         - weight
 *         - belt
 *       properties:
 *         userId:
 *           type: integer
 *           description: ID del usuario asociado
 *           example: 1
 *         clubId:
 *           type: integer
 *           description: ID del club
 *           example: 1
 *         categoryId:
 *           type: integer
 *           description: ID de la categoría
 *           example: 1
 *         firstName:
 *           type: string
 *           description: Nombre del competidor
 *           example: "Carlos"
 *         lastName:
 *           type: string
 *           description: Apellido del competidor
 *           example: "Mendoza"
 *         gender:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *           description: Género del competidor
 *           example: "MALE"
 *         birthDate:
 *           type: string
 *           format: date-time
 *           description: Fecha de nacimiento
 *           example: "2000-05-15T00:00:00.000Z"
 *         weight:
 *           type: number
 *           format: decimal
 *           description: Peso en kilogramos
 *           example: 75.5
 *         height:
 *           type: number
 *           format: decimal
 *           description: Altura en centímetros (opcional)
 *           example: 180.0
 *         belt:
 *           type: string
 *           description: Grado o cinturón actual
 *           example: "1° DAN"
 *         yearsPractice:
 *           type: integer
 *           description: Años de práctica (opcional)
 *           example: 8
 *         bloodType:
 *           type: string
 *           description: Tipo de sangre (opcional)
 *           example: "O+"
 *         emergencyContact:
 *           type: string
 *           description: Contacto de emergencia (opcional)
 *           example: "María Mendoza"
 *         emergencyPhone:
 *           type: string
 *           description: Teléfono de emergencia (opcional)
 *           example: "+1234567890"
 *         medicalNotes:
 *           type: string
 *           description: Notas médicas importantes (opcional)
 *           example: "Alérgico a penicilina"
 *         photoUrl:
 *           type: string
 *           description: URL de la foto del competidor (opcional)
 *
 *     UpdateCompetitorRequest:
 *       type: object
 *       properties:
 *         firstName:
 *           type: string
 *           description: Nombre del competidor
 *         lastName:
 *           type: string
 *           description: Apellido del competidor
 *         gender:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *           description: Género del competidor
 *         birthDate:
 *           type: string
 *           format: date-time
 *           description: Fecha de nacimiento
 *         weight:
 *           type: number
 *           format: decimal
 *           description: Peso en kilogramos
 *         height:
 *           type: number
 *           format: decimal
 *           description: Altura en centímetros
 *         belt:
 *           type: string
 *           description: Grado o cinturón actual
 *         yearsPractice:
 *           type: integer
 *           description: Años de práctica
 *         bloodType:
 *           type: string
 *           description: Tipo de sangre
 *         emergencyContact:
 *           type: string
 *           description: Contacto de emergencia
 *         emergencyPhone:
 *           type: string
 *           description: Teléfono de emergencia
 *         medicalNotes:
 *           type: string
 *           description: Notas médicas importantes
 *         photoUrl:
 *           type: string
 *           description: URL de la foto del competidor
 *         clubId:
 *           type: integer
 *           description: ID del club (para cambio de club)
 *         categoryId:
 *           type: integer
 *           description: ID de la categoría (para cambio de categoría)
 *         isActive:
 *           type: boolean
 *           description: Estado activo del competidor
 *
 *     CompetitorSearchQuery:
 *       type: object
 *       properties:
 *         search:
 *           type: string
 *           description: Búsqueda por nombre o apellido
 *         clubId:
 *           type: integer
 *           description: Filtrar por club
 *         categoryId:
 *           type: integer
 *           description: Filtrar por categoría
 *         gender:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *           description: Filtrar por género
 *         minAge:
 *           type: integer
 *           description: Edad mínima
 *         maxAge:
 *           type: integer
 *           description: Edad máxima
 *         minWeight:
 *           type: number
 *           description: Peso mínimo
 *         maxWeight:
 *           type: number
 *           description: Peso máximo
 *         belt:
 *           type: string
 *           description: Filtrar por cinturón
 *         isActive:
 *           type: boolean
 *           description: Filtrar por estado activo
 *         page:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *           description: Número de página
 *         limit:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *           description: Cantidad de resultados por página
 *         sortBy:
 *           type: string
 *           enum: [firstName, lastName, weight, createdAt, updatedAt]
 *           default: lastName
 *           description: Campo para ordenar
 *         sortOrder:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *           description: Orden de clasificación
 *
 *     ApiResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           description: Indica si la operación fue exitosa
 *         message:
 *           type: string
 *           description: Mensaje descriptivo del resultado
 *         data:
 *           type: object
 *           description: Datos de respuesta (varía según endpoint)
 *         error:
 *           type: string
 *           description: Mensaje de error si la operación falló
 *         pagination:
 *           type: object
 *           properties:
 *             page:
 *               type: integer
 *               description: Página actual
 *             limit:
 *               type: integer
 *               description: Resultados por página
 *             total:
 *               type: integer
 *               description: Total de registros
 *             totalPages:
 *               type: integer
 *               description: Total de páginas
 */

// Validación de schemas con Zod
const createCompetitorSchema = z.object({
  userId: z.number().int().positive().optional(), // Hacer userId opcional
  clubId: z.number().int().positive(),
  categoryId: z.number().int().positive(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  gender: z.enum(['MALE', 'FEMALE', 'MIXED']),
  birthDate: z.string().datetime(),
  weight: z.number().positive(),
  height: z.number().positive().optional(),
  belt: z.string().min(1).max(50),
  yearsPractice: z.number().int().min(0).optional(),
  bloodType: z.string().max(10).optional(),
  emergencyContact: z.string().max(200).optional(),
  emergencyPhone: z.string().max(20).optional(),
  medicalNotes: z.string().max(1000).optional(),
  photoUrl: z.string().url().optional(),
})

const updateCompetitorSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'MIXED']).optional(),
  birthDate: z.string().datetime().optional(),
  weight: z.number().positive().optional(),
  height: z.number().positive().optional(),
  belt: z.string().min(1).max(50).optional(),
  yearsPractice: z.number().int().min(0).optional(),
  bloodType: z.string().max(10).optional(),
  emergencyContact: z.string().max(200).optional(),
  emergencyPhone: z.string().max(20).optional(),
  medicalNotes: z.string().max(1000).optional(),
  photoUrl: z.string().url().optional(),
  clubId: z.number().int().positive().optional(),
  categoryId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
})

/**
 * @swagger
 * /api/competitors:
 *   get:
 *     summary: Obtener lista de competidores
 *     description: Retorna una lista paginada de competidores con filtros opcionales
 *     tags: [Competitors]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Búsqueda por nombre o apellido
 *       - in: query
 *         name: clubId
 *         schema:
 *           type: integer
 *         description: Filtrar por club
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Filtrar por categoría
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, MIXED]
 *         description: Filtrar por género
 *       - in: query
 *         name: minAge
 *         schema:
 *           type: integer
 *         description: Edad mínima
 *       - in: query
 *         name: maxAge
 *         schema:
 *           type: integer
 *         description: Edad máxima
 *       - in: query
 *         name: minWeight
 *         schema:
 *           type: number
 *         description: Peso mínimo
 *       - in: query
 *         name: maxWeight
 *         schema:
 *           type: number
 *         description: Peso máximo
 *       - in: query
 *         name: belt
 *         schema:
 *           type: string
 *         description: Filtrar por cinturón
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filtrar por estado activo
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
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [firstName, lastName, weight, createdAt, updatedAt]
 *           default: lastName
 *         description: Campo para ordenar
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Orden de clasificación
 *     responses:
 *       200:
 *         description: Lista de competidores obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         competitors:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Competitor'
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
/**
 * @swagger
 * /api/competitors:
 *   get:
 *     summary: Obtiene lista de competidores
 *     description: Retorna todos los competidores con filtros opcionales y paginación
 *     tags: [Competitors]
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
 *         description: Resultados por página
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Búsqueda por nombre
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE]
 *         description: Filtrar por género
 *       - in: query
 *         name: clubId
 *         schema:
 *           type: integer
 *         description: Filtrar por club
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filtrar por estado activo
 *     responses:
 *       200:
 *         description: Lista de competidores obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Competitor'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: integer }
 *                     limit: { type: integer }
 *                     total: { type: integer }
 *                     totalPages: { type: integer }
 *       500:
 *         description: Error interno del servidor
 */
router.get('/', async (req, res) => {
  try {
    const {
      search,
      clubId,
      categoryId,
      gender,
      minAge,
      maxAge,
      minWeight,
      maxWeight,
      belt,
      isActive,
      page = 1,
      limit = 20,
      sortBy = 'lastName',
      sortOrder = 'asc',
    } = req.query

    // Construir filtros
    const where: any = {}

    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
      ]
    }

    if (clubId) where.clubId = parseInt(clubId as string)
    if (categoryId) where.categoryId = parseInt(categoryId as string)
    if (gender) where.gender = gender
    if (belt) where.belt = { contains: belt as string, mode: 'insensitive' }
    if (typeof isActive !== 'undefined') where.isActive = isActive === 'true'

    // Filtros de peso
    if (minWeight || maxWeight) {
      where.weight = {}
      if (minWeight) where.weight.gte = parseFloat(minWeight as string)
      if (maxWeight) where.weight.lte = parseFloat(maxWeight as string)
    }

    // Filtros de edad (calculada desde birthDate)
    if (minAge || maxAge) {
      const currentDate = new Date()
      if (maxAge) {
        const minBirthDate = new Date(
          currentDate.getFullYear() - parseInt(maxAge as string),
          currentDate.getMonth(),
          currentDate.getDate(),
        )
        where.birthDate = { ...where.birthDate, gte: minBirthDate }
      }
      if (minAge) {
        const maxBirthDate = new Date(
          currentDate.getFullYear() - parseInt(minAge as string),
          currentDate.getMonth(),
          currentDate.getDate(),
        )
        where.birthDate = { ...where.birthDate, lte: maxBirthDate }
      }
    }

    // Paginación
    const pageNum = parseInt(page as string) || 1
    const limitNum = Math.min(parseInt(limit as string) || 20, 100)
    const skip = (pageNum - 1) * limitNum

    // Ordenamiento
    const orderBy: any = {}
    orderBy[sortBy as string] = sortOrder as 'asc' | 'desc'

    // Obtener competidores con relaciones
    const [competitors, total] = await Promise.all([
      prisma.competitor.findMany({
        where,
        skip,
        take: limitNum,
        orderBy,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phoneNumber: true,
            },
          },
          club: {
            select: {
              id: true,
              name: true,
              city: true,
              country: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              minAge: true,
              maxAge: true,
              minWeight: true,
              maxWeight: true,
              gender: true,
            },
          },
        },
      }),
      prisma.competitor.count({ where }),
    ])

    const totalPages = Math.ceil(total / limitNum)

    return res.json({
      success: true,
      data: {
        competitors,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
        },
      },
    })
  } catch (error) {
    console.error('Error fetching competitors:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener competidores',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/competitors:
 *   post:
 *     summary: Crear un nuevo competidor
 *     description: Registra un nuevo competidor en el sistema
 *     tags: [Competitors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateCompetitorRequest'
 *           example:
 *             userId: 1
 *             clubId: 1
 *             categoryId: 1
 *             firstName: "Carlos"
 *             lastName: "Mendoza"
 *             gender: "MALE"
 *             birthDate: "2000-05-15T00:00:00.000Z"
 *             weight: 75.5
 *             height: 180.0
 *             belt: "1° DAN"
 *             yearsPractice: 8
 *             bloodType: "O+"
 *             emergencyContact: "María Mendoza"
 *             emergencyPhone: "+1234567890"
 *             medicalNotes: "Alérgico a penicilina"
 *     responses:
 *       201:
 *         description: Competidor creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Competitor'
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       409:
 *         description: Competidor ya existe
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/', async (req, res) => {
  try {
    // Validar datos de entrada
    const validatedData = createCompetitorSchema.parse(req.body)

    // Verificar que el usuario existe (solo si se proporciona userId)
    if (validatedData.userId) {
      const user = await prisma.user.findUnique({
        where: { id: validatedData.userId },
      })

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Usuario no encontrado',
        })
      }
    }

    // Verificar que el club existe
    const club = await prisma.club.findUnique({
      where: { id: validatedData.clubId },
    })

    if (!club) {
      return res.status(400).json({
        success: false,
        message: 'Club no encontrado',
      })
    }

    // Verificar que la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: validatedData.categoryId },
    })

    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Categoría no encontrada',
      })
    }

    // Verificar si ya existe un competidor con el mismo userId y categoría (solo si se proporciona userId)
    if (validatedData.userId) {
      const existingCompetitor = await prisma.competitor.findFirst({
        where: {
          userId: validatedData.userId,
          categoryId: validatedData.categoryId,
        },
      })

      if (existingCompetitor) {
        return res.status(409).json({
          success: false,
          message:
            'El usuario ya está registrado como competidor en esta categoría',
        })
      }
    }

    // Convertir la fecha de nacimiento
    const birthDate = new Date(validatedData.birthDate)

    // Crear el competidor
    const newCompetitor = await prisma.competitor.create({
      data: {
        ...validatedData,
        birthDate,
        years_practice: validatedData.yearsPractice,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phoneNumber: true,
          },
        },
        club: {
          select: {
            id: true,
            name: true,
            city: true,
            country: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            minAge: true,
            maxAge: true,
            minWeight: true,
            maxWeight: true,
            gender: true,
          },
        },
      },
    })

    return res.status(201).json({
      success: true,
      message: 'Competidor creado exitosamente',
      data: newCompetitor,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    console.error('Error creating competitor:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al crear competidor',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/competitors/{id}:
 *   get:
 *     summary: Obtener un competidor por ID
 *     description: Retorna los detalles completos de un competidor específico
 *     tags: [Competitors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del competidor
 *     responses:
 *       200:
 *         description: Competidor encontrado
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Competitor'
 *       404:
 *         description: Competidor no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const competitorId = parseInt(id)

    if (isNaN(competitorId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de competidor inválido',
      })
    }

    const competitor = await prisma.competitor.findUnique({
      where: { id: competitorId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phoneNumber: true,
            role: true,
          },
        },
        club: {
          select: {
            id: true,
            name: true,
            logo: true,
            city: true,
            country: true,
            representative: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            minAge: true,
            maxAge: true,
            minWeight: true,
            maxWeight: true,
            gender: true,
            style: true,
          },
        },
        blueMatches: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
          take: 5,
          orderBy: {
            createdAt: 'desc',
          },
        },
        redMatches: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
          take: 5,
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    })

    if (!competitor) {
      return res.status(404).json({
        success: false,
        message: 'Competidor no encontrado',
      })
    }

    return res.json({
      success: true,
      data: competitor,
    })
  } catch (error) {
    console.error('Error fetching competitor:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener competidor',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/competitors/{id}:
 *   put:
 *     summary: Actualizar un competidor
 *     description: Actualiza los datos de un competidor existente
 *     tags: [Competitors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del competidor
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateCompetitorRequest'
 *           example:
 *             firstName: "Carlos Alberto"
 *             weight: 76.0
 *             belt: "2° DAN"
 *             yearsPractice: 9
 *     responses:
 *       200:
 *         description: Competidor actualizado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Competitor'
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Competidor no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const competitorId = parseInt(id)

    if (isNaN(competitorId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de competidor inválido',
      })
    }

    // Validar datos de entrada
    const validatedData = updateCompetitorSchema.parse(req.body)

    // Verificar que el competidor existe
    const existingCompetitor = await prisma.competitor.findUnique({
      where: { id: competitorId },
    })

    if (!existingCompetitor) {
      return res.status(404).json({
        success: false,
        message: 'Competidor no encontrado',
      })
    }

    // Si se actualiza el club, verificar que existe
    if (validatedData.clubId) {
      const club = await prisma.club.findUnique({
        where: { id: validatedData.clubId },
      })

      if (!club) {
        return res.status(400).json({
          success: false,
          message: 'Club no encontrado',
        })
      }
    }

    // Si se actualiza la categoría, verificar que existe
    if (validatedData.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: validatedData.categoryId },
      })

      if (!category) {
        return res.status(400).json({
          success: false,
          message: 'Categoría no encontrada',
        })
      }

      // Verificar que no hay conflicto con otro competidor en la nueva categoría
      if (validatedData.categoryId !== existingCompetitor.categoryId) {
        const conflictingCompetitor = await prisma.competitor.findFirst({
          where: {
            userId: existingCompetitor.userId,
            categoryId: validatedData.categoryId,
            id: { not: competitorId },
          },
        })

        if (conflictingCompetitor) {
          return res.status(409).json({
            success: false,
            message:
              'El usuario ya está registrado como competidor en esta categoría',
          })
        }
      }
    }

    // Preparar datos para actualización
    const updateData: any = { ...validatedData }

    // Convertir fecha de nacimiento si se proporciona
    if (validatedData.birthDate) {
      updateData.birthDate = new Date(validatedData.birthDate)
    }

    // Mapear yearsPractice al campo correcto de la base de datos
    if (validatedData.yearsPractice !== undefined) {
      updateData.years_practice = validatedData.yearsPractice
      delete updateData.yearsPractice
    }

    // Actualizar el competidor
    const updatedCompetitor = await prisma.competitor.update({
      where: { id: competitorId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phoneNumber: true,
          },
        },
        club: {
          select: {
            id: true,
            name: true,
            city: true,
            country: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            minAge: true,
            maxAge: true,
            minWeight: true,
            maxWeight: true,
            gender: true,
          },
        },
      },
    })

    return res.json({
      success: true,
      message: 'Competidor actualizado exitosamente',
      data: updatedCompetitor,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        error: error.errors,
      })
    }

    console.error('Error updating competitor:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al actualizar competidor',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/competitors/{id}:
 *   delete:
 *     summary: Eliminar un competidor
 *     description: Elimina lógicamente un competidor (marca como inactivo)
 *     tags: [Competitors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del competidor
 *     responses:
 *       200:
 *         description: Competidor eliminado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Competidor no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const competitorId = parseInt(id)

    if (isNaN(competitorId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de competidor inválido',
      })
    }

    // Verificar que el competidor existe
    const existingCompetitor = await prisma.competitor.findUnique({
      where: { id: competitorId },
    })

    if (!existingCompetitor) {
      return res.status(404).json({
        success: false,
        message: 'Competidor no encontrado',
      })
    }

    // Eliminación lógica (marcar como inactivo)
    await prisma.competitor.update({
      where: { id: competitorId },
      data: { isActive: false },
    })

    return res.json({
      success: true,
      message: 'Competidor eliminado exitosamente',
    })
  } catch (error) {
    console.error('Error deleting competitor:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al eliminar competidor',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/competitors/{id}/matches:
 *   get:
 *     summary: Obtener combates de un competidor
 *     description: Retorna el historial de combates de un competidor específico
 *     tags: [Competitors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del competidor
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED]
 *         description: Filtrar por estado del combate
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Cantidad de resultados
 *     responses:
 *       200:
 *         description: Combates del competidor obtenidos exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         matches:
 *                           type: array
 *                           items:
 *                             type: object
 *                         competitor:
 *                           type: object
 *       404:
 *         description: Competidor no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/:id/matches', async (req, res) => {
  try {
    const { id } = req.params
    const { status, limit = 10 } = req.query
    const competitorId = parseInt(id)

    if (isNaN(competitorId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de competidor inválido',
      })
    }

    // Verificar que el competidor existe
    const competitor = await prisma.competitor.findUnique({
      where: { id: competitorId },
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
    })

    if (!competitor) {
      return res.status(404).json({
        success: false,
        message: 'Competidor no encontrado',
      })
    }

    const limitNum = Math.min(parseInt(limit as string) || 10, 50)

    // Construir filtros para los combates
    const matchWhere: any = {
      OR: [
        { blueCompetitorId: competitorId },
        { redCompetitorId: competitorId },
      ],
    }

    if (status) {
      matchWhere.status = status
    }

    // Obtener combates
    const matches = await prisma.match.findMany({
      where: matchWhere,
      take: limitNum,
      orderBy: {
        createdAt: 'desc',
      },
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
      },
    })

    return res.json({
      success: true,
      data: {
        competitor,
        matches,
      },
    })
  } catch (error) {
    console.error('Error fetching competitor matches:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al obtener combates del competidor',
      error: (error as Error).message,
    })
  }
})

export default router
