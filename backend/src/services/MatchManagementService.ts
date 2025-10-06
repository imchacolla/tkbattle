/**
 * Servicio para gestión de combates y puntuación en tiempo real
 * Maneja la lógica de puntuación, rounds y persistencia en base de datos
 * Adaptado para el sistema de controles de jueces DAEDO
 */

import { PrismaClient } from '@prisma/client'
import { ControlEvent, controlMappingService } from './ControlMappingService'
import { WebSocketService } from './WebSocketService'

const prisma = new PrismaClient()

export interface MatchState {
  id: number
  blueCompetitorId: number
  redCompetitorId: number
  currentRound: number
  numberOfRounds: number
  roundDuration: number
  timeRemaining: number
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED' | 'CANCELLED'
  blueScore: number
  redScore: number
  bluePenalties: number
  redPenalties: number
  blueHits: number
  redHits: number
  startTime?: Date
  endTime?: Date
}

export interface ScoreEvent {
  matchId: number
  roundNumber: number
  competitor: 'blue' | 'red'
  technique: 'cabeza' | 'giro' | 'puno'
  points: number
  judgeNumber: number
  controlEvent: ControlEvent
  timestamp: Date
}

export class MatchManagementService {
  private static instance: MatchManagementService
  private activeMatches: Map<number, MatchState> = new Map()
  private webSocketService!: WebSocketService

  private constructor() {
    // Inicialización diferida para evitar problemas de dependencias circulares
  }

  private initializeWebSocketService() {
    if (!this.webSocketService) {
      this.webSocketService = WebSocketService.getInstance()
    }
  }

  public static getInstance(): MatchManagementService {
    if (!MatchManagementService.instance) {
      MatchManagementService.instance = new MatchManagementService()
    }
    return MatchManagementService.instance
  }

  /**
   * Inicia un nuevo combate
   */
  async startMatch(matchData: {
    blueCompetitorId: number
    redCompetitorId: number
    operatorUserId: number
    roundDuration: number
    numberOfRounds: number
    scoringMode: string
    deviceMode: string
  }): Promise<MatchState> {
    this.initializeWebSocketService()
    try {
      // Crear combate en base de datos
      const match = await prisma.match.create({
        data: {
          ...matchData,
          status: 'IN_PROGRESS',
          currentRound: 1,
          timeRemaining: matchData.roundDuration,
          startTime: new Date(),
          communicationEstablished: true,
          scoringMode: matchData.scoringMode as any, // Cast para evitar error de tipo
        },
      })

      // Crear primer round
      await prisma.roundResult.create({
        data: {
          matchId: match.id,
          roundNumber: 1,
          startTime: new Date(),
        },
      })

      // Crear estado en memoria
      const matchState: MatchState = {
        id: match.id,
        blueCompetitorId: matchData.blueCompetitorId,
        redCompetitorId: matchData.redCompetitorId,
        currentRound: 1,
        numberOfRounds: matchData.numberOfRounds,
        roundDuration: matchData.roundDuration,
        timeRemaining: matchData.roundDuration,
        status: 'IN_PROGRESS',
        blueScore: 0,
        redScore: 0,
        bluePenalties: 0,
        redPenalties: 0,
        blueHits: 0,
        redHits: 0,
        startTime: new Date(),
      }

      this.activeMatches.set(match.id, matchState)

      // Notificar a clientes
      this.webSocketService.broadcast('match_started', {
        match: matchState,
        message: 'Combate iniciado',
      })

      console.log(`✅ Combate iniciado: ID ${match.id}`)
      return matchState
    } catch (error) {
      console.error('❌ Error al iniciar combate:', error)
      throw error
    }
  }

  /**
   * Procesa eventos de control de jueces DAEDO
   */
  async processControlEvent(value: number, matchId?: number): Promise<void> {
    this.initializeWebSocketService()
    try {
      // Identificar control usando el nuevo sistema de jueces
      const controlEvent = controlMappingService.identifyControl(value)
      if (!controlEvent) {
        console.log(`⚠️  Valor de control no reconocido: ${value}`)
        this.webSocketService.broadcast('hardware_event', {
          message: `⚠️  Valor no reconocido: ${value}`,
          data: {
            type: 'unknown',
            value,
            hex: `0x${value.toString(16).padStart(2, '0')}`,
          },
          timestamp: new Date(),
        })
        return
      }

      // Si no hay matchId, usar el primer combate activo
      const activeMatchId = matchId || this.getActiveMatchId()
      if (!activeMatchId) {
        console.log(
          '⚠️  No hay combates activos - Enviando evento directamente al frontend',
        )

        // Enviar evento de hardware directamente al frontend
        this.webSocketService.broadcast('hardware_event', {
          value: value,
          hex: `0x${value.toString(16).padStart(2, '0')}`,
          judgeNumber: controlEvent.judgeNumber,
          competitor: controlEvent.competitor,
          technique: controlEvent.technique,
          points: controlEvent.points,
          timestamp: new Date(),
        })
        return
      }

      controlEvent.matchId = activeMatchId

      // Obtener estado del combate
      const matchState = this.activeMatches.get(activeMatchId)
      if (!matchState || matchState.status !== 'IN_PROGRESS') {
        console.log(`⚠️  Combate ${activeMatchId} no está en progreso`)
        return
      }

      // Procesar puntuación automáticamente
      await this.processScoreEvent(matchState, controlEvent)

      // Actualizar estado en memoria y notificar
      this.activeMatches.set(activeMatchId, matchState)
      this.webSocketService.broadcast('match_updated', {
        match: matchState,
        lastEvent: controlEvent,
      })

      this.webSocketService.broadcast('control_event', {
        judgeNumber: controlEvent.judgeNumber,
        competitor: controlEvent.competitor,
        technique: controlEvent.technique,
        points: controlEvent.points,
        value: controlEvent.buttonValue,
        timestamp: controlEvent.timestamp,
        message: `Juez ${
          controlEvent.judgeNumber
        }: ${controlEvent.competitor.toUpperCase()} ${
          controlEvent.technique
        } (+${controlEvent.points})`,
      })
    } catch (error) {
      console.error('❌ Error procesando evento de control:', error)
    }
  }

  /**
   * Procesa evento de puntuación del juez
   */
  private async processScoreEvent(
    matchState: MatchState,
    controlEvent: ControlEvent,
  ): Promise<void> {
    // Los puntos ya vienen definidos en el controlEvent según la técnica
    const points = controlEvent.points

    // Actualizar puntuación y hits
    if (controlEvent.competitor === 'blue') {
      matchState.blueScore += points
      matchState.blueHits++
    } else {
      matchState.redScore += points
      matchState.redHits++
    }

    // Guardar en base de datos
    await this.updateRoundResult(matchState, controlEvent, points)

    // Registrar evento de hardware
    await this.logHardwareEvent(matchState.id, controlEvent)

    console.log(
      `🥋 PUNTO: ${controlEvent.competitor.toUpperCase()} +${points} | ${
        controlEvent.technique
      } | Juez ${controlEvent.judgeNumber} | Combate ${matchState.id}`,
    )
  }

  /**
   * Actualiza resultado del round actual
   */
  private async updateRoundResult(
    matchState: MatchState,
    controlEvent: ControlEvent,
    points: number,
  ): Promise<void> {
    const updateData: any = {
      updatedAt: new Date(),
    }

    if (controlEvent.competitor === 'blue') {
      updateData.bluePoints = matchState.blueScore
      updateData.blueHits = matchState.blueHits
      updateData.bluePenalties = matchState.bluePenalties
    } else {
      updateData.redPoints = matchState.redScore
      updateData.redHits = matchState.redHits
      updateData.redPenalties = matchState.redPenalties
    }

    await prisma.roundResult.updateMany({
      where: {
        matchId: matchState.id,
        roundNumber: matchState.currentRound,
      },
      data: updateData,
    })
  }

  /**
   * Registra evento de hardware en base de datos
   */
  private async logHardwareEvent(
    matchId: number,
    controlEvent: ControlEvent,
  ): Promise<void> {
    // Buscar o crear protocolo identifier
    const protocolId = await this.getOrCreateProtocolIdentifier(controlEvent)

    await prisma.hardwareConnection.create({
      data: {
        matchId,
        protocolId,
        power: controlEvent.buttonValue,
        timestamp: controlEvent.timestamp,
        processed: true,
        rawData: JSON.stringify({
          controlId: controlEvent.controlId,
          technique: controlEvent.technique,
          competitor: controlEvent.competitor,
          judgeNumber: controlEvent.judgeNumber,
          points: controlEvent.points,
        }),
      },
    })
  }

  /**
   * Obtiene o crea identificador de protocolo
   */
  private async getOrCreateProtocolIdentifier(
    controlEvent: ControlEvent,
  ): Promise<number> {
    const existing = await prisma.protocolIdentifier.findUnique({
      where: { dataIdentifier: controlEvent.buttonValue },
    })

    if (existing) {
      return existing.id
    }

    const created = await prisma.protocolIdentifier.create({
      data: {
        dataIdentifier: controlEvent.buttonValue,
        judgeNumber: controlEvent.judgeNumber,
        actionType: 'JUDGE_SCORE',
        competitorColor: controlEvent.competitor.toUpperCase(),
        deviceType: 'DAEDO_JUDGE_CONTROL',
        isElectronic: true,
        fixedPowerData: controlEvent.buttonValue,
        pointsAwarded: controlEvent.points,
        description: controlMappingService.getButtonDescription(
          controlEvent.buttonValue,
        ),
      },
    })

    return created.id
  }

  /**
   * Pausa un combate
   */
  async pauseMatch(matchId: number): Promise<void> {
    const matchState = this.activeMatches.get(matchId)
    if (matchState) {
      matchState.status = 'PAUSED'

      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'PAUSED' },
      })

      this.webSocketService.broadcast('match_paused', {
        matchId,
        message: 'Combate pausado',
      })
    }
  }

  /**
   * Reanuda un combate
   */
  async resumeMatch(matchId: number): Promise<void> {
    const matchState = this.activeMatches.get(matchId)
    if (matchState) {
      matchState.status = 'IN_PROGRESS'

      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'IN_PROGRESS' },
      })

      this.webSocketService.broadcast('match_resumed', {
        matchId,
        message: 'Combate reanudado',
      })
    }
  }

  /**
   * Finaliza el round actual
   */
  async endCurrentRound(matchId: number): Promise<void> {
    const matchState = this.activeMatches.get(matchId)
    if (!matchState) return

    // Actualizar round actual
    await prisma.roundResult.updateMany({
      where: {
        matchId,
        roundNumber: matchState.currentRound,
      },
      data: {
        endTime: new Date(),
        duration: matchState.roundDuration - matchState.timeRemaining,
        roundWinner:
          matchState.blueScore > matchState.redScore
            ? 'blue'
            : matchState.redScore > matchState.blueScore
            ? 'red'
            : 'tie',
      },
    })

    if (matchState.currentRound < matchState.numberOfRounds) {
      // Crear siguiente round
      matchState.currentRound++
      matchState.timeRemaining = matchState.roundDuration
      matchState.blueScore = 0
      matchState.redScore = 0

      await prisma.roundResult.create({
        data: {
          matchId,
          roundNumber: matchState.currentRound,
          startTime: new Date(),
        },
      })

      this.webSocketService.broadcast('round_ended', {
        matchId,
        currentRound: matchState.currentRound,
        message: `Round ${matchState.currentRound - 1} finalizado`,
      })
    } else {
      // Finalizar combate
      await this.endMatch(matchId)
    }
  }

  /**
   * Finaliza un combate
   */
  async endMatch(matchId: number): Promise<void> {
    const matchState = this.activeMatches.get(matchId)
    if (!matchState) return

    matchState.status = 'COMPLETED'
    matchState.endTime = new Date()

    // Determinar ganador general
    const rounds = await prisma.roundResult.findMany({
      where: { matchId },
    })

    let blueRoundsWon = 0
    let redRoundsWon = 0

    rounds.forEach((round) => {
      if (round.roundWinner === 'blue') blueRoundsWon++
      else if (round.roundWinner === 'red') redRoundsWon++
    })

    const winnerColor =
      blueRoundsWon > redRoundsWon
        ? 'blue'
        : redRoundsWon > blueRoundsWon
        ? 'red'
        : null

    await prisma.match.update({
      where: { id: matchId },
      data: {
        status: 'COMPLETED',
        endTime: new Date(),
        winnerColor,
      },
    })

    this.activeMatches.delete(matchId)

    this.webSocketService.broadcast('match_completed', {
      matchId,
      winner: winnerColor,
      message: 'Combate finalizado',
    })

    console.log(
      `🏆 Combate ${matchId} finalizado. Ganador: ${winnerColor || 'Empate'}`,
    )
  }

  /**
   * Obtiene el ID del primer combate activo
   */
  private getActiveMatchId(): number | null {
    for (const [matchId, matchState] of this.activeMatches) {
      if (matchState.status === 'IN_PROGRESS') {
        return matchId
      }
    }
    return null
  }

  /**
   * Obtiene estado de un combate
   */
  getMatchState(matchId: number): MatchState | undefined {
    return this.activeMatches.get(matchId)
  }

  /**
   * Obtiene todos los combates activos
   */
  getActiveMatches(): MatchState[] {
    return Array.from(this.activeMatches.values())
  }

  /**
   * Obtiene estadísticas del combate
   */
  async getMatchStatistics(matchId: number) {
    const rounds = await prisma.roundResult.findMany({
      where: { matchId },
      orderBy: { roundNumber: 'asc' },
    })

    const hardwareEvents = await prisma.hardwareConnection.findMany({
      where: { matchId },
      include: { protocolIdentifier: true },
      orderBy: { timestamp: 'asc' },
    })

    return {
      rounds,
      hardwareEvents,
      totalEvents: hardwareEvents.length,
      judgeActivity: this.getJudgeActivityStats(hardwareEvents),
    }
  }

  /**
   * Obtiene estadísticas de actividad de jueces
   */
  private getJudgeActivityStats(hardwareEvents: any[]) {
    const judgeStats = {
      judge_1: 0,
      judge_2: 0,
      judge_3: 0,
    }

    hardwareEvents.forEach((event) => {
      if (event.rawData) {
        try {
          const data = JSON.parse(event.rawData)
          if (data.controlId) {
            judgeStats[data.controlId as keyof typeof judgeStats]++
          }
        } catch (e) {
          // Ignorar errores de parsing
        }
      }
    })

    return judgeStats
  }
}

// Exportar instancia singleton
// Función helper para obtener la instancia sin forzar inicialización inmediata
export const getMatchManagementService = () =>
  MatchManagementService.getInstance()
