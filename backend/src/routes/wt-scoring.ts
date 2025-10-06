import { Router } from 'express'
import { z } from 'zod'
import { PrismaClient } from '@prisma/client'
import WTScoringService from '../services/WTScoringService'

const router = Router()
const prisma = new PrismaClient()

// Get WTScoringService instance (will be set by main app)
let wtScoringService: WTScoringService

export const setWTScoringService = (service: WTScoringService) => {
  wtScoringService = service
}

// Validation schemas
const addPenaltySchema = z.object({
  competitor: z.enum(['BLUE', 'RED']),
  reason: z.string().min(1),
  awardedBy: z.number().int().positive(),
})

const annulConsensusSchema = z.object({
  consensusId: z.number().int().positive(),
  annulledBy: z.number().int().positive(),
})

const processButtonSchema = z.object({
  hexValue: z.string().regex(/^0x[0-9A-Fa-f]+$/),
})

/**
 * @swagger
 * components:
 *   schemas:
 *     JudgeButtonPress:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         matchId:
 *           type: integer
 *         judgeId:
 *           type: integer
 *           description: Judge ID (1, 2, or 3)
 *         competitor:
 *           type: string
 *           enum: [BLUE, RED]
 *         technique:
 *           type: string
 *           enum: [PUNCH_BODY, KICK_BODY, KICK_HEAD, KICK_BODY_TURN, KICK_HEAD_TURN]
 *         points:
 *           type: integer
 *         timestamp:
 *           type: string
 *           format: date-time
 *         hexValue:
 *           type: string
 *         isValid:
 *           type: boolean
 *
 *     JudgeConsensus:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         matchId:
 *           type: integer
 *         competitor:
 *           type: string
 *           enum: [BLUE, RED]
 *         technique:
 *           type: string
 *         points:
 *           type: integer
 *         judgeCount:
 *           type: integer
 *         timestamp:
 *           type: string
 *           format: date-time
 *         isAwarded:
 *           type: boolean
 *         isAnnulled:
 *           type: boolean
 *
 *     MatchPenalty:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         matchId:
 *           type: integer
 *         competitor:
 *           type: string
 *           enum: [BLUE, RED]
 *         reason:
 *           type: string
 *         pointsAwarded:
 *           type: integer
 *         timestamp:
 *           type: string
 *           format: date-time
 *         isActive:
 *           type: boolean
 *
 *     HardwareMapping:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         hexValue:
 *           type: string
 *         judgeId:
 *           type: integer
 *         competitor:
 *           type: string
 *           enum: [BLUE, RED]
 *         technique:
 *           type: string
 *         points:
 *           type: integer
 *         description:
 *           type: string
 *         isActive:
 *           type: boolean
 */

/**
 * @swagger
 * /wt-scoring/matches/{matchId}/start-monitoring:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Start consensus monitoring for a match
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Monitoring started successfully
 *       404:
 *         description: Match not found
 */
router.post('/matches/:matchId/start-monitoring', async (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId)

    // Verify match exists
    const match = await prisma.match.findUnique({ where: { id: matchId } })
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' })
    }

    wtScoringService.startConsensusMonitoring(matchId)

    return res.json({
      success: true,
      message: `Consensus monitoring started for match ${matchId}`,
    })
  } catch (error) {
    console.error('Error starting monitoring:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/matches/{matchId}/stop-monitoring:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Stop consensus monitoring for a match
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Monitoring stopped successfully
 */
router.post('/matches/:matchId/stop-monitoring', async (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId)
    wtScoringService.stopConsensusMonitoring(matchId)

    res.json({
      success: true,
      message: `Consensus monitoring stopped for match ${matchId}`,
    })
  } catch (error) {
    console.error('Error stopping monitoring:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/matches/{matchId}/button-press:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Process a button press from hardware
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - hexValue
 *             properties:
 *               hexValue:
 *                 type: string
 *                 pattern: '^0x[0-9A-Fa-f]+$'
 *                 example: "0x11"
 *     responses:
 *       200:
 *         description: Button press processed successfully
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Match not found
 */
router.post('/matches/:matchId/button-press', async (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId)
    const { hexValue } = processButtonSchema.parse(req.body)

    // Verify match exists
    const match = await prisma.match.findUnique({ where: { id: matchId } })
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' })
    }

    await wtScoringService.processButtonPress(matchId, hexValue)

    return res.json({
      success: true,
      message: `Button press processed for match ${matchId}`,
      data: { hexValue },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ success: false, error: 'Invalid input', details: error.errors })
    }
    console.error('Error processing button press:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/matches/{matchId}/penalty:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Add a penalty (Gam-jeom) to a competitor
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - competitor
 *               - reason
 *               - awardedBy
 *             properties:
 *               competitor:
 *                 type: string
 *                 enum: [BLUE, RED]
 *               reason:
 *                 type: string
 *                 example: "Salirse del área"
 *               awardedBy:
 *                 type: integer
 *                 description: User ID of the referee
 *     responses:
 *       200:
 *         description: Penalty added successfully
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Match not found
 */
router.post('/matches/:matchId/penalty', async (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId)
    const { competitor, reason, awardedBy } = addPenaltySchema.parse(req.body)

    // Verify match exists
    const match = await prisma.match.findUnique({ where: { id: matchId } })
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' })
    }

    await wtScoringService.addPenalty(matchId, competitor, reason, awardedBy)

    return res.json({
      success: true,
      message: `Penalty added to ${competitor}`,
      data: { competitor, reason, pointsAwarded: 1 },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ success: false, error: 'Invalid input', details: error.errors })
    }
    console.error('Error adding penalty:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/consensus/{consensusId}/annul:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Annul a consensus (remove awarded points)
 *     parameters:
 *       - in: path
 *         name: consensusId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - annulledBy
 *             properties:
 *               annulledBy:
 *                 type: integer
 *                 description: User ID of the referee
 *     responses:
 *       200:
 *         description: Consensus annulled successfully
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Consensus not found
 */
router.post('/consensus/:consensusId/annul', async (req, res) => {
  try {
    const consensusId = parseInt(req.params.consensusId)
    const { annulledBy } = annulConsensusSchema.parse(req.body)

    await wtScoringService.annulConsensus(consensusId, annulledBy)

    return res.json({
      success: true,
      message: `Consensus ${consensusId} annulled`,
      data: { consensusId, annulledBy },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ success: false, error: 'Invalid input', details: error.errors })
    }
    console.error('Error annulling consensus:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/matches/{matchId}/statistics:
 *   get:
 *     tags:
 *       - WT Scoring
 *     summary: Get detailed match statistics
 *     parameters:
 *       - in: path
 *         name: matchId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Match statistics retrieved successfully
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
 *                     buttonPresses:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/JudgeButtonPress'
 *                     consensus:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/JudgeConsensus'
 *                     penalties:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/MatchPenalty'
 *                     roundResults:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/RoundResult'
 *       404:
 *         description: Match not found
 */
router.get('/matches/:matchId/statistics', async (req, res) => {
  try {
    const matchId = parseInt(req.params.matchId)

    const statistics = await wtScoringService.getMatchStatistics(matchId)

    if (!statistics) {
      return res
        .status(404)
        .json({
          success: false,
          error: 'Match not found or error retrieving statistics',
        })
    }

    return res.json({
      success: true,
      data: statistics,
    })
  } catch (error) {
    console.error('Error getting match statistics:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/hardware-mapping:
 *   get:
 *     tags:
 *       - WT Scoring
 *     summary: Get all hardware mappings
 *     responses:
 *       200:
 *         description: Hardware mappings retrieved successfully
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
 *                     $ref: '#/components/schemas/HardwareMapping'
 */
router.get('/hardware-mapping', async (req, res) => {
  try {
    const mappings = await prisma.hardwareMapping.findMany({
      where: { isActive: true },
      orderBy: [{ judgeId: 'asc' }, { hexValue: 'asc' }],
    })

    res.json({
      success: true,
      data: mappings,
    })
  } catch (error) {
    console.error('Error getting hardware mappings:', error)
    res.status(500).json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/hardware-mapping:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Create or update hardware mapping
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - hexValue
 *               - judgeId
 *               - competitor
 *               - technique
 *               - points
 *             properties:
 *               hexValue:
 *                 type: string
 *                 pattern: '^0x[0-9A-Fa-f]+$'
 *               judgeId:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 3
 *               competitor:
 *                 type: string
 *                 enum: [BLUE, RED]
 *               technique:
 *                 type: string
 *                 enum: [PUNCH_BODY, KICK_BODY, KICK_HEAD, KICK_BODY_TURN, KICK_HEAD_TURN]
 *               points:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Hardware mapping created/updated successfully
 *       400:
 *         description: Invalid input
 */
router.post('/hardware-mapping', async (req, res) => {
  try {
    const mappingSchema = z.object({
      hexValue: z.string().regex(/^0x[0-9A-Fa-f]+$/),
      judgeId: z.number().int().min(1).max(3),
      competitor: z.enum(['BLUE', 'RED']),
      technique: z.enum([
        'PUNCH_BODY',
        'KICK_BODY',
        'KICK_HEAD',
        'KICK_BODY_TURN',
        'KICK_HEAD_TURN',
      ]),
      points: z.number().int().min(1).max(5),
      description: z.string().optional(),
    })

    const data = mappingSchema.parse(req.body)

    const mapping = await prisma.hardwareMapping.upsert({
      where: { hexValue: data.hexValue },
      update: data,
      create: data,
    })

    return res.json({
      success: true,
      message: 'Hardware mapping saved successfully',
      data: mapping,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res
        .status(400)
        .json({ success: false, error: 'Invalid input', details: error.errors })
    }
    console.error('Error saving hardware mapping:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/hardware-mapping/{hexValue}:
 *   delete:
 *     tags:
 *       - WT Scoring
 *     summary: Deactivate a hardware mapping
 *     parameters:
 *       - in: path
 *         name: hexValue
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Hardware mapping deactivated successfully
 *       404:
 *         description: Hardware mapping not found
 */
router.delete('/hardware-mapping/:hexValue', async (req, res) => {
  try {
    const hexValue = req.params.hexValue

    const mapping = await prisma.hardwareMapping.findUnique({
      where: { hexValue },
    })

    if (!mapping) {
      return res
        .status(404)
        .json({ success: false, error: 'Hardware mapping not found' })
    }

    await prisma.hardwareMapping.update({
      where: { hexValue },
      data: { isActive: false },
    })

    return res.json({
      success: true,
      message: 'Hardware mapping deactivated successfully',
    })
  } catch (error) {
    console.error('Error deactivating hardware mapping:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

/**
 * @swagger
 * /wt-scoring/initialize:
 *   post:
 *     tags:
 *       - WT Scoring
 *     summary: Initialize default hardware mappings
 *     responses:
 *       200:
 *         description: Hardware mappings initialized successfully
 */
router.post('/initialize', async (req, res) => {
  try {
    await wtScoringService.initializeHardwareMapping()

    return res.json({
      success: true,
      message: 'Hardware mappings initialized successfully',
    })
  } catch (error) {
    console.error('Error initializing hardware mappings:', error)
    return res
      .status(500)
      .json({ success: false, error: 'Internal server error' })
  }
})

export default router
