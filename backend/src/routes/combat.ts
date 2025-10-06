/**
 * Rutas para gestión de combates y controles DAEDO
 */

import { Router } from 'express'
import { z } from 'zod'
import { getMatchManagementService } from '../services/MatchManagementService'
import { controlMappingService } from '../services/ControlMappingService'

const router = Router()

// Esquemas de validación
const startMatchSchema = z
  .object({
    blueCompetitorId: z.number().positive(),
    redCompetitorId: z.number().positive(),
    operatorUserId: z.number().positive(),
    roundDuration: z.number().min(60).max(600), // 1-10 minutos
    numberOfRounds: z.number().min(1).max(5),
    scoringMode: z
      .enum(['ELECTRONIC', 'MANUAL', 'HYBRID'])
      .default('ELECTRONIC'),
    deviceMode: z.string().default('DAEDO_PROTOCOL'),
  })
  .refine((data) => data.blueCompetitorId !== data.redCompetitorId, {
    message: 'Los competidores deben ser diferentes',
    path: ['redCompetitorId'],
  })

const controlAssignmentSchema = z.object({
  controlId: z.string(),
  competitor: z.enum(['blue', 'red', 'referee']),
})

/**
 * POST /api/combat/start
 * Inicia un nuevo combate
 */
router.post('/start', async (req, res) => {
  try {
    const matchData = startMatchSchema.parse(req.body)

    const matchState = await getMatchManagementService().startMatch(matchData)

    return res.status(201).json({
      success: true,
      message: 'Combate iniciado exitosamente',
      data: matchState,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors,
      })
    }

    console.error('Error iniciando combate:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * GET /api/combat/active
 * Obtiene todos los combates activos
 */
router.get('/active', (req, res) => {
  try {
    const activeMatches = getMatchManagementService().getActiveMatches()

    res.json({
      success: true,
      data: activeMatches,
      count: activeMatches.length,
    })
  } catch (error) {
    console.error('Error obteniendo combates activos:', error)
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * GET /api/combat/:id
 * Obtiene estado de un combate específico
 */
router.get('/:id', (req, res) => {
  try {
    const matchId = parseInt(req.params.id)
    if (isNaN(matchId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de combate inválido',
      })
    }

    const matchState = getMatchManagementService().getMatchState(matchId)

    if (!matchState) {
      return res.status(404).json({
        success: false,
        message: 'Combate no encontrado',
      })
    }

    return res.json({
      success: true,
      data: matchState,
    })
  } catch (error) {
    console.error('Error obteniendo estado del combate:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * POST /api/combat/:id/pause
 * Pausa un combate
 */
router.post('/:id/pause', async (req, res) => {
  try {
    const matchId = parseInt(req.params.id)
    if (isNaN(matchId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de combate inválido',
      })
    }

    await getMatchManagementService().pauseMatch(matchId)

    return res.json({
      success: true,
      message: 'Combate pausado exitosamente',
    })
  } catch (error) {
    console.error('Error pausando combate:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * POST /api/combat/:id/resume
 * Reanuda un combate
 */
router.post('/:id/resume', async (req, res) => {
  try {
    const matchId = parseInt(req.params.id)
    if (isNaN(matchId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de combate inválido',
      })
    }

    await getMatchManagementService().resumeMatch(matchId)

    return res.json({
      success: true,
      message: 'Combate reanudado exitosamente',
    })
  } catch (error) {
    console.error('Error reanudando combate:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * POST /api/combat/:id/end
 * Finaliza un combate
 */
router.post('/:id/end', async (req, res) => {
  try {
    const matchId = parseInt(req.params.id)
    if (isNaN(matchId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de combate inválido',
      })
    }

    await getMatchManagementService().endMatch(matchId)

    return res.json({
      success: true,
      message: 'Combate finalizado exitosamente',
    })
  } catch (error) {
    console.error('Error finalizando combate:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * GET /api/combat/:id/statistics
 * Obtiene estadísticas detalladas de un combate
 */
router.get('/:id/statistics', async (req, res) => {
  try {
    const matchId = parseInt(req.params.id)
    if (isNaN(matchId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de combate inválido',
      })
    }

    const statistics = await getMatchManagementService().getMatchStatistics(
      matchId,
    )

    return res.json({
      success: true,
      data: statistics,
    })
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * GET /api/combat/controls/mapping
 * Obtiene configuración actual de controles
 */
router.get('/controls/mapping', (req, res) => {
  try {
    const controls = controlMappingService.getAllControlConfigs()
    const stats = controlMappingService.getControlStats()

    return res.json({
      success: true,
      data: {
        controls,
        stats,
      },
    })
  } catch (error) {
    console.error('Error obteniendo configuración de controles:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * PUT /api/combat/controls/assignment
 * Actualiza asignación de control a competidor
 */
router.put('/controls/assignment', (req, res) => {
  try {
    // TODO: Implementar asignación de controles
    return res.status(501).json({
      success: false,
      message: 'Funcionalidad no implementada aún',
    })
  } catch (error) {
    console.error('Error actualizando asignación de control:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

/**
 * POST /api/combat/test-control
 * Prueba manual de control (para testing)
 */
router.post('/test-control', async (req, res) => {
  try {
    const { value, matchId } = z
      .object({
        value: z.number().min(0).max(255),
        matchId: z.number().optional(),
      })
      .parse(req.body)

    await getMatchManagementService().processControlEvent(value, matchId)

    return res.json({
      success: true,
      message: 'Evento de control procesado exitosamente',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: error.errors,
      })
    }

    console.error('Error procesando evento de control:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
    })
  }
})

export default router
