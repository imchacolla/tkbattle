import { PrismaClient } from '@prisma/client'
import { WebSocketService } from './WebSocketService'

const prisma = new PrismaClient()

interface ButtonPress {
  judgeId: number
  competitor: 'BLUE' | 'RED'
  technique:
    | 'PUNCH_BODY'
    | 'KICK_BODY'
    | 'KICK_HEAD'
    | 'KICK_BODY_TURN'
    | 'KICK_HEAD_TURN'
  points: number
  timestamp: Date
  hexValue?: string
}

interface ConsensusResult {
  competitor: 'BLUE' | 'RED'
  technique: string
  points: number
  judgeCount: number
  buttonPresses: ButtonPress[]
}

export class WTScoringService {
  private webSocketService: WebSocketService
  private consensusTimeWindow = 1000 // 1 second in milliseconds
  private consensusCheckInterval = 100 // Check every 100ms
  private activeMatches = new Map<
    number,
    {
      intervalId: NodeJS.Timeout
      recentPresses: ButtonPress[]
    }
  >()

  constructor(webSocketService: WebSocketService) {
    this.webSocketService = webSocketService
  }

  /**
   * Initialize hardware mapping in database
   */
  async initializeHardwareMapping() {
    const defaultMappings = [
      // Judge 1
      {
        hexValue: '0x11',
        judgeId: 1,
        competitor: 'BLUE' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 1 - Blue Head Kick',
      },
      {
        hexValue: '0x12',
        judgeId: 1,
        competitor: 'BLUE' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 1 - Blue Body Kick',
      },
      {
        hexValue: '0x13',
        judgeId: 1,
        competitor: 'RED' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 1 - Red Head Kick',
      },
      {
        hexValue: '0x14',
        judgeId: 1,
        competitor: 'RED' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 1 - Red Body Kick',
      },

      // Judge 2
      {
        hexValue: '0x21',
        judgeId: 2,
        competitor: 'BLUE' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 2 - Blue Head Kick',
      },
      {
        hexValue: '0x22',
        judgeId: 2,
        competitor: 'BLUE' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 2 - Blue Body Kick',
      },
      {
        hexValue: '0x23',
        judgeId: 2,
        competitor: 'RED' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 2 - Red Head Kick',
      },
      {
        hexValue: '0x24',
        judgeId: 2,
        competitor: 'RED' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 2 - Red Body Kick',
      },

      // Judge 3
      {
        hexValue: '0x31',
        judgeId: 3,
        competitor: 'BLUE' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 3 - Blue Head Kick',
      },
      {
        hexValue: '0x32',
        judgeId: 3,
        competitor: 'BLUE' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 3 - Blue Body Kick',
      },
      {
        hexValue: '0x33',
        judgeId: 3,
        competitor: 'RED' as const,
        technique: 'KICK_HEAD' as const,
        points: 3,
        description: 'Judge 3 - Red Head Kick',
      },
      {
        hexValue: '0x34',
        judgeId: 3,
        competitor: 'RED' as const,
        technique: 'KICK_BODY' as const,
        points: 2,
        description: 'Judge 3 - Red Body Kick',
      },
    ]

    for (const mapping of defaultMappings) {
      await prisma.hardwareMapping.upsert({
        where: { hexValue: mapping.hexValue },
        update: mapping,
        create: mapping,
      })
    }

    console.log('✅ Hardware mapping initialized')
  }

  /**
   * Start monitoring for consensus on a specific match
   */
  startConsensusMonitoring(matchId: number) {
    if (this.activeMatches.has(matchId)) {
      console.log(`⚠️ Consensus monitoring already active for match ${matchId}`)
      return
    }

    const matchData = {
      intervalId: setInterval(() => {
        this.checkForConsensus(matchId)
      }, this.consensusCheckInterval),
      recentPresses: [],
    }

    this.activeMatches.set(matchId, matchData)
    console.log(`🟢 Started consensus monitoring for match ${matchId}`)
  }

  /**
   * Stop monitoring for consensus on a specific match
   */
  stopConsensusMonitoring(matchId: number) {
    const matchData = this.activeMatches.get(matchId)
    if (matchData) {
      clearInterval(matchData.intervalId)
      this.activeMatches.delete(matchId)
      console.log(`🔴 Stopped consensus monitoring for match ${matchId}`)
    }
  }

  /**
   * Process a button press from hardware
   */
  async processButtonPress(matchId: number, hexValue: string): Promise<void> {
    try {
      // Get mapping for this hex value
      const mapping = await prisma.hardwareMapping.findUnique({
        where: { hexValue, isActive: true },
      })

      if (!mapping) {
        console.log(`⚠️ No mapping found for hex value: ${hexValue}`)
        return
      }

      const buttonPress: ButtonPress = {
        judgeId: mapping.judgeId,
        competitor: mapping.competitor as 'BLUE' | 'RED',
        technique: mapping.technique as any,
        points: mapping.points,
        timestamp: new Date(),
        hexValue,
      }

      // Save to database
      await prisma.judgeButtonPress.create({
        data: {
          matchId,
          judgeId: buttonPress.judgeId,
          competitor: buttonPress.competitor,
          technique: buttonPress.technique,
          points: buttonPress.points,
          hexValue: buttonPress.hexValue,
          timestamp: buttonPress.timestamp,
        },
      })

      // Add to recent presses for consensus checking
      const matchData = this.activeMatches.get(matchId)
      if (matchData) {
        matchData.recentPresses.push(buttonPress)

        // Clean old presses (older than consensus window)
        const cutoffTime = new Date(Date.now() - this.consensusTimeWindow)
        matchData.recentPresses = matchData.recentPresses.filter(
          (press) => press.timestamp > cutoffTime,
        )
      }

      // Emit button press event
      // Emitir evento por WebSocket
      this.webSocketService.broadcast('judgeButtonPress', {
        judgeId: buttonPress.judgeId,
        competitor: buttonPress.competitor,
        technique: buttonPress.technique,
        points: buttonPress.points,
        timestamp: buttonPress.timestamp,
      })

      console.log(
        `📝 Button press recorded: Judge ${buttonPress.judgeId} - ${buttonPress.competitor} ${buttonPress.technique} (${buttonPress.points}pts)`,
      )
    } catch (error) {
      console.error('❌ Error processing button press:', error)
    }
  }

  /**
   * Check for consensus among judges
   */
  private async checkForConsensus(matchId: number): Promise<void> {
    const matchData = this.activeMatches.get(matchId)
    if (!matchData || matchData.recentPresses.length < 2) {
      return
    }

    // Group presses by competitor and technique
    const groups = new Map<string, ButtonPress[]>()

    for (const press of matchData.recentPresses) {
      const key = `${press.competitor}-${press.technique}`
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key)!.push(press)
    }

    // Check each group for consensus (2+ judges)
    for (const [key, presses] of groups) {
      if (presses.length >= 2) {
        // Check if we already have a consensus for this exact combination
        const judgeIds = [...new Set(presses.map((p) => p.judgeId))]

        if (judgeIds.length >= 2) {
          await this.createConsensus(matchId, presses)
        }
      }
    }
  }

  /**
   * Create a consensus and award points
   */
  private async createConsensus(
    matchId: number,
    presses: ButtonPress[],
  ): Promise<void> {
    try {
      // Get the earliest timestamp as reference
      const earliestPress = presses.reduce((earliest, press) =>
        press.timestamp < earliest.timestamp ? press : earliest,
      )

      const judgeIds = [...new Set(presses.map((p) => p.judgeId))]

      // Check if we already created a consensus for this exact situation
      const existingConsensus = await prisma.judgeConsensus.findFirst({
        where: {
          matchId,
          competitor: earliestPress.competitor,
          technique: earliestPress.technique,
          timestamp: {
            gte: new Date(
              earliestPress.timestamp.getTime() - this.consensusTimeWindow,
            ),
            lte: new Date(
              earliestPress.timestamp.getTime() + this.consensusTimeWindow,
            ),
          },
        },
      })

      if (existingConsensus) {
        console.log(`⚠️ Consensus already exists for this combination`)
        return
      }

      // Create consensus record
      const consensus = await prisma.judgeConsensus.create({
        data: {
          matchId,
          competitor: earliestPress.competitor,
          technique: earliestPress.technique,
          points: earliestPress.points,
          judgeCount: judgeIds.length,
          timestamp: earliestPress.timestamp,
          timeWindowMs: this.consensusTimeWindow,
        },
      })

      // Mark the button presses as valid and link to consensus
      const pressIds = presses.map((p) => ({
        matchId,
        judgeId: p.judgeId,
        timestamp: p.timestamp,
      }))

      for (const press of presses) {
        await prisma.judgeButtonPress.updateMany({
          where: {
            matchId,
            judgeId: press.judgeId,
            competitor: press.competitor,
            technique: press.technique,
            timestamp: press.timestamp,
          },
          data: {
            isValid: true,
            consensusId: consensus.id,
          },
        })
      }

      // Update match score
      await this.updateMatchScore(
        matchId,
        earliestPress.competitor,
        earliestPress.points,
      )

      // Emit consensus event
      // Emitir evento de consenso
      this.webSocketService.broadcast('consensusReached', {
        matchId,
        competitor: earliestPress.competitor,
        technique: earliestPress.technique,
        points: earliestPress.points,
        judgeCount: judgeIds.length,
        judgeIds,
        consensusId: consensus.id,
      })

      console.log(
        `🎯 CONSENSUS REACHED: ${earliestPress.competitor} ${earliestPress.technique} - ${earliestPress.points} points (${judgeIds.length} judges)`,
      )

      // Remove processed presses from recent list
      const matchData = this.activeMatches.get(matchId)
      if (matchData) {
        matchData.recentPresses = matchData.recentPresses.filter(
          (p) =>
            !presses.some(
              (cp) =>
                cp.judgeId === p.judgeId &&
                cp.timestamp.getTime() === p.timestamp.getTime(),
            ),
        )
      }
    } catch (error) {
      console.error('❌ Error creating consensus:', error)
    }
  }

  /**
   * Update match score based on consensus
   */
  private async updateMatchScore(
    matchId: number,
    competitor: 'BLUE' | 'RED',
    points: number,
  ): Promise<void> {
    try {
      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: { roundResults: true },
      })

      if (!match) {
        console.error(`❌ Match ${matchId} not found`)
        return
      }

      // Get current round result
      let currentRound = match.roundResults.find(
        (r) => r.roundNumber === match.currentRound,
      )

      if (!currentRound) {
        // Create round result if it doesn't exist
        currentRound = await prisma.roundResult.create({
          data: {
            matchId,
            roundNumber: match.currentRound,
            startTime: new Date(),
            bluePoints: 0,
            redPoints: 0,
            bluePenalties: 0,
            redPenalties: 0,
            blueHits: 0,
            redHits: 0,
          },
        })
      }

      // Update points
      const updateData =
        competitor === 'BLUE'
          ? {
              bluePoints: currentRound.bluePoints + points,
              blueHits: currentRound.blueHits + 1,
            }
          : {
              redPoints: currentRound.redPoints + points,
              redHits: currentRound.redHits + 1,
            }

      await prisma.roundResult.update({
        where: { id: currentRound.id },
        data: updateData,
      })

      // Emit score update
      const updatedRound = await prisma.roundResult.findUnique({
        where: { id: currentRound.id },
      })

      // Emitir evento de actualización de puntuación
      this.webSocketService.broadcast('scoreUpdate', {
        matchId,
        roundNumber: match.currentRound,
        bluePoints: updatedRound!.bluePoints,
        redPoints: updatedRound!.redPoints,
        bluePenalties: updatedRound!.bluePenalties,
        redPenalties: updatedRound!.redPenalties,
      })

      console.log(
        `📊 Score updated: Match ${matchId}, Round ${
          match.currentRound
        } - Blue: ${updatedRound!.bluePoints}, Red: ${updatedRound!.redPoints}`,
      )
    } catch (error) {
      console.error('❌ Error updating match score:', error)
    }
  }

  /**
   * Add penalty (Gam-jeom) - Called by referee
   */
  async addPenalty(
    matchId: number,
    competitor: 'BLUE' | 'RED',
    reason: string,
    awardedBy: number,
  ): Promise<void> {
    try {
      // Create penalty record
      const penalty = await prisma.matchPenalty.create({
        data: {
          matchId,
          competitor,
          reason,
          pointsAwarded: 1, // Standard penalty gives 1 point to opponent
          awardedBy,
        },
      })

      // Add point to opponent
      const opponentCompetitor = competitor === 'BLUE' ? 'RED' : 'BLUE'
      await this.updateMatchScore(matchId, opponentCompetitor, 1)

      // Emit penalty event
      // Emitir evento de penalización
      this.webSocketService.broadcast('penaltyAdded', {
        matchId,
        competitor,
        reason,
        pointsAwarded: 1,
        penaltyId: penalty.id,
      })

      console.log(
        `⚠️ Penalty added: ${competitor} - ${reason} (+1 point to ${opponentCompetitor})`,
      )
    } catch (error) {
      console.error('❌ Error adding penalty:', error)
    }
  }

  /**
   * Annul a consensus (points removal) - Called by referee
   */
  async annulConsensus(consensusId: number, annulledBy: number): Promise<void> {
    try {
      const consensus = await prisma.judgeConsensus.findUnique({
        where: { id: consensusId },
        include: { match: true },
      })

      if (!consensus || consensus.isAnnulled) {
        console.log(`⚠️ Consensus ${consensusId} not found or already annulled`)
        return
      }

      // Mark consensus as annulled
      await prisma.judgeConsensus.update({
        where: { id: consensusId },
        data: {
          isAnnulled: true,
          isAwarded: false,
          annulledBy,
          annulledAt: new Date(),
        },
      })

      // Remove points from match score
      await this.updateMatchScore(
        consensus.matchId,
        consensus.competitor,
        -consensus.points,
      )

      // Emit annulment event
      // Emitir evento de anulación
      this.webSocketService.broadcast('consensusAnnulled', {
        matchId: consensus.matchId,
        consensusId,
        competitor: consensus.competitor,
        pointsRemoved: consensus.points,
        annulledBy,
      })

      console.log(
        `❌ Consensus annulled: ${consensus.competitor} -${consensus.points} points`,
      )
    } catch (error) {
      console.error('❌ Error annulling consensus:', error)
    }
  }

  /**
   * Get match statistics
   */
  async getMatchStatistics(matchId: number) {
    try {
      const [
        buttonPresses,
        consensus,
        penalties,
        roundResults,
      ] = await Promise.all([
        prisma.judgeButtonPress.findMany({
          where: { matchId },
          orderBy: { timestamp: 'desc' },
        }),
        prisma.judgeConsensus.findMany({
          where: { matchId },
          orderBy: { timestamp: 'desc' },
        }),
        prisma.matchPenalty.findMany({
          where: { matchId, isActive: true },
          include: { referee: { select: { firstName: true, lastName: true } } },
          orderBy: { timestamp: 'desc' },
        }),
        prisma.roundResult.findMany({
          where: { matchId },
          orderBy: { roundNumber: 'asc' },
        }),
      ])

      return {
        buttonPresses,
        consensus,
        penalties,
        roundResults,
        totalButtonPresses: buttonPresses.length,
        validButtonPresses: buttonPresses.filter((bp) => bp.isValid).length,
        consensusCount: consensus.filter((c) => !c.isAnnulled).length,
        penaltyCount: penalties.length,
      }
    } catch (error) {
      console.error('❌ Error getting match statistics:', error)
      return null
    }
  }

  /**
   * Clean up when service is destroyed
   */
  destroy() {
    for (const [matchId] of this.activeMatches) {
      this.stopConsensusMonitoring(matchId)
    }
  }
}

export default WTScoringService
