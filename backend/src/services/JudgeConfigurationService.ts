/**
 * Servicio para configuración y gestión de jueces en el sistema DAEDO
 * Permite asignar nombres y controlar la configuración de los 3 jueces
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export interface JudgeInfo {
  judgeId: number
  name: string
  isActive: boolean
  specialization?: string
  level?: string
}

export interface JudgeConfiguration {
  id?: number
  judge1Name: string
  judge2Name: string
  judge3Name: string
  tournament?: string
  category?: string
  isActive: boolean
  createdAt?: Date
}

export class JudgeConfigurationService {
  /**
   * Obtiene la configuración actual de jueces
   */
  static async getCurrentConfiguration(): Promise<JudgeConfiguration | null> {
    try {
      const config = await prisma.judgeConfiguration.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      })

      return config
    } catch (error) {
      console.error('Error getting judge configuration:', error)
      throw error
    }
  }

  /**
   * Crea o actualiza la configuración de jueces
   */
  static async setJudgeConfiguration(
    config: Omit<JudgeConfiguration, 'id' | 'createdAt'>,
  ): Promise<JudgeConfiguration> {
    try {
      // Desactivar configuración anterior
      await prisma.judgeConfiguration.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      })

      // Crear nueva configuración
      const newConfig = await prisma.judgeConfiguration.create({
        data: {
          judge1Name: config.judge1Name,
          judge2Name: config.judge2Name,
          judge3Name: config.judge3Name,
          judge1Id: 1, // Default IDs
          judge2Id: 2,
          judge3Id: 3,
          judge1Position: 'Izquierda',
          judge2Position: 'Centro',
          judge3Position: 'Derecha',
          judge1ControlMin: 193,
          judge1ControlMax: 203,
          judge2ControlMin: 209,
          judge2ControlMax: 219,
          judge3ControlMin: 225,
          judge3ControlMax: 235,
          scoringMode: 'ELECTRONIC',
          competitionLevel: 'REGIONAL',
          tournament: config.tournament,
          category: config.category,
          isActive: true,
        },
      })

      return newConfig
    } catch (error) {
      console.error('Error setting judge configuration:', error)
      throw error
    }
  }

  /**
   * Obtiene la información de un juez específico
   */
  static async getJudgeInfo(judgeId: number): Promise<JudgeInfo | null> {
    try {
      const config = await this.getCurrentConfiguration()
      if (!config) return null

      const judgeName = this.getJudgeNameById(judgeId, config)

      return {
        judgeId,
        name: judgeName,
        isActive: config.isActive,
        specialization: 'Taekwondo',
        level: 'Certificado',
      }
    } catch (error) {
      console.error('Error getting judge info:', error)
      throw error
    }
  }

  /**
   * Obtiene todos los jueces configurados
   */
  static async getAllJudges(): Promise<JudgeInfo[]> {
    try {
      const config = await this.getCurrentConfiguration()
      if (!config) {
        return [
          { judgeId: 1, name: 'Juez 1', isActive: false },
          { judgeId: 2, name: 'Juez 2', isActive: false },
          { judgeId: 3, name: 'Juez 3', isActive: false },
        ]
      }

      return [
        {
          judgeId: 1,
          name: config.judge1Name,
          isActive: config.isActive,
          specialization: 'Taekwondo',
          level: 'Certificado',
        },
        {
          judgeId: 2,
          name: config.judge2Name,
          isActive: config.isActive,
          specialization: 'Taekwondo',
          level: 'Certificado',
        },
        {
          judgeId: 3,
          name: config.judge3Name,
          isActive: config.isActive,
          specialization: 'Taekwondo',
          level: 'Certificado',
        },
      ]
    } catch (error) {
      console.error('Error getting all judges:', error)
      throw error
    }
  }

  /**
   * Registra un juez individual
   */
  static async registerJudge(
    judgeData: Omit<JudgeInfo, 'judgeId'>,
  ): Promise<any> {
    try {
      const judge = await prisma.judge.create({
        data: {
          name: judgeData.name,
          level: judgeData.level || 'Certificado',
          certification: 'B1', // Default certification
          experience: 0, // Default experience
          specialization: judgeData.specialization || 'Taekwondo',
          isActive: judgeData.isActive,
        },
      })

      return judge
    } catch (error) {
      console.error('Error registering judge:', error)
      throw error
    }
  }

  /**
   * Obtiene lista de jueces registrados para selección
   */
  static async getAvailableJudges(): Promise<any[]> {
    try {
      const judges = await prisma.judge.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      })

      return judges
    } catch (error) {
      console.error('Error getting available judges:', error)
      throw error
    }
  }

  /**
   * Helper para obtener nombre de juez por ID
   */
  private static getJudgeNameById(
    judgeId: number,
    config: JudgeConfiguration,
  ): string {
    switch (judgeId) {
      case 1:
        return config.judge1Name
      case 2:
        return config.judge2Name
      case 3:
        return config.judge3Name
      default:
        return `Juez ${judgeId}`
    }
  }

  /**
   * Valida que la configuración de jueces sea válida
   */
  static validateConfiguration(
    config: JudgeConfiguration,
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!config.judge1Name || config.judge1Name.trim().length === 0) {
      errors.push('El nombre del Juez 1 es obligatorio')
    }

    if (!config.judge2Name || config.judge2Name.trim().length === 0) {
      errors.push('El nombre del Juez 2 es obligatorio')
    }

    if (!config.judge3Name || config.judge3Name.trim().length === 0) {
      errors.push('El nombre del Juez 3 es obligatorio')
    }

    // Verificar que no haya nombres duplicados
    const names = [config.judge1Name, config.judge2Name, config.judge3Name]
    const uniqueNames = new Set(names.map((name) => name?.trim().toLowerCase()))

    if (uniqueNames.size !== names.length) {
      errors.push('Los nombres de los jueces deben ser únicos')
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }

  /**
   * Resetea la configuración actual
   */
  static async resetConfiguration(): Promise<void> {
    try {
      await prisma.judgeConfiguration.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      })
    } catch (error) {
      console.error('Error resetting judge configuration:', error)
      throw error
    }
  }
}

export default JudgeConfigurationService
