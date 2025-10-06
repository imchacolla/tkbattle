import { Router } from 'express'
import { PrismaClient } from '@prisma/client'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Clubs
 *   description: Gestión de clubes
 */

/**
 * @swagger
 * /api/clubs:
 *   get:
 *     summary: Obtener todos los clubes
 *     description: Retorna todos los clubes registrados con conteo de competidores
 *     tags: [Clubs]
 *     responses:
 *       200:
 *         description: Lista de clubes obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 allOf:
 *                   - $ref: '#/components/schemas/Club'
 *                   - type: object
 *                     properties:
 *                       _count:
 *                         type: object
 *                         properties:
 *                           competitors:
 *                             type: integer
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get all clubs
router.get('/', async (req, res) => {
  try {
    const clubs = await prisma.club.findMany({
      include: {
        _count: {
          select: {
            competitors: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    })
    res.json(clubs)
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching clubs',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/clubs/{id}:
 *   get:
 *     summary: Obtener un club por ID
 *     description: Retorna los detalles de un club específico incluyendo competidores
 *     tags: [Clubs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID del club
 *     responses:
 *       200:
 *         description: Club obtenido exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Club'
 *                 - type: object
 *                   properties:
 *                     competitors:
 *                       type: array
 *                       items:
 *                         allOf:
 *                           - $ref: '#/components/schemas/Competitor'
 *                           - type: object
 *                             properties:
 *                               user:
 *                                 type: object
 *                                 properties:
 *                                   firstName:
 *                                     type: string
 *                                   lastName:
 *                                     type: string
 *                     _count:
 *                       type: object
 *                       properties:
 *                         competitors:
 *                           type: integer
 *       404:
 *         description: Club no encontrado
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
// Get club by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const club = await prisma.club.findUnique({
      where: { id: parseInt(id) },
      include: {
        competitors: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            category: true,
          },
        },
        _count: {
          select: {
            competitors: true,
          },
        },
      },
    })

    if (!club) {
      return res.status(404).json({ error: 'Club not found' })
    }

    res.json(club)
  } catch (error) {
    res.status(500).json({
      error: 'Error fetching club',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

// Create new club
router.post('/', async (req, res) => {
  try {
    const {
      name,
      city,
      country,
      address,
      phoneNumber,
      email,
      website,
    } = req.body

    const club = await prisma.club.create({
      data: {
        name,
        city,
        country,
        address,
        phoneNumber,
        email,
        website,
      },
      include: {
        _count: {
          select: {
            competitors: true,
          },
        },
      },
    })

    res.status(201).json(club)
  } catch (error) {
    res.status(500).json({
      error: 'Error creating club',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

export default router
