/**
 * Servicio centralizado para mapeo de controles DAEDO
 * Sistema de 6 botones manejado por jueces:
 * - 3 botones para competidor AZUL (cabeza, giro, puño)
 * - 3 botones para competidor ROJO (cabeza, giro, puño)
 */

export interface ControlButton {
  value: number
  hex: string
  button: string
  technique: 'cabeza' | 'giro' | 'puno'
  competitor: 'blue' | 'red'
  points: number
  description: string
}

export interface JudgeControlConfig {
  id: string
  name: string
  judgeNumber: number
  blueButtons: ControlButton[]
  redButtons: ControlButton[]
  allButtons: ControlButton[]
}

export interface ControlEvent {
  controlId: string
  buttonValue: number
  technique: 'cabeza' | 'giro' | 'puno'
  competitor: 'blue' | 'red'
  points: number
  timestamp: Date
  matchId?: number
  judgeNumber: number
}

export class ControlMappingService {
  private static instance: ControlMappingService
  private judgeControls: Map<string, JudgeControlConfig> = new Map()

  private constructor() {
    this.initializeJudgeControls()
  }

  public static getInstance(): ControlMappingService {
    if (!ControlMappingService.instance) {
      ControlMappingService.instance = new ControlMappingService()
    }
    return ControlMappingService.instance
  }

  /**
   * Inicializa la configuración de controles de jueces
   * Sistema DAEDO: 6 botones por control de juez
   */
  private initializeJudgeControls(): void {
    // Control del Juez 1 (valores 193-207)
    const judge1Control: JudgeControlConfig = {
      id: 'judge_1',
      name: 'Control Juez 1',
      judgeNumber: 1,
      blueButtons: [
        {
          value: 199,
          hex: '0xC7',
          button: 'A',
          technique: 'cabeza',
          competitor: 'blue',
          points: 3,
          description: 'Juez 1 - AZUL Cabeza (3 pts)',
        },
        {
          value: 195,
          hex: '0xC3',
          button: 'B',
          technique: 'giro',
          competitor: 'blue',
          points: 4,
          description: 'Juez 1 - AZUL Giro (4 pts)',
        },
        {
          value: 207,
          hex: '0xCF',
          button: 'C',
          technique: 'puno',
          competitor: 'blue',
          points: 1,
          description: 'Juez 1 - AZUL Puño (1 pt)',
        },
      ],
      redButtons: [
        {
          value: 197,
          hex: '0xC5',
          button: 'D',
          technique: 'cabeza',
          competitor: 'red',
          points: 3,
          description: 'Juez 1 - ROJO Cabeza (3 pts)',
        },
        {
          value: 193,
          hex: '0xC1',
          button: 'E',
          technique: 'giro',
          competitor: 'red',
          points: 4,
          description: 'Juez 1 - ROJO Giro (4 pts)',
        },
        {
          value: 201,
          hex: '0xC9',
          button: 'F',
          technique: 'puno',
          competitor: 'red',
          points: 1,
          description: 'Juez 1 - ROJO Puño (1 pt)',
        },
      ],
      allButtons: [],
    }

    // Combinar todos los botones para búsqueda rápida
    judge1Control.allButtons = [
      ...judge1Control.blueButtons,
      ...judge1Control.redButtons,
    ]

    // Control del Juez 2 (valores 209-223)
    const judge2Control: JudgeControlConfig = {
      id: 'judge_2',
      name: 'Control Juez 2',
      judgeNumber: 2,
      blueButtons: [
        {
          value: 215,
          hex: '0xD7',
          button: 'A',
          technique: 'cabeza',
          competitor: 'blue',
          points: 3,
          description: 'Juez 2 - AZUL Cabeza (3 pts)',
        },
        {
          value: 211,
          hex: '0xD3',
          button: 'B',
          technique: 'giro',
          competitor: 'blue',
          points: 4,
          description: 'Juez 2 - AZUL Giro (4 pts)',
        },
        {
          value: 223,
          hex: '0xDF',
          button: 'C',
          technique: 'puno',
          competitor: 'blue',
          points: 1,
          description: 'Juez 2 - AZUL Puño (1 pt)',
        },
      ],
      redButtons: [
        {
          value: 213,
          hex: '0xD5',
          button: 'D',
          technique: 'cabeza',
          competitor: 'red',
          points: 3,
          description: 'Juez 2 - ROJO Cabeza (3 pts)',
        },
        {
          value: 209,
          hex: '0xD1',
          button: 'E',
          technique: 'giro',
          competitor: 'red',
          points: 4,
          description: 'Juez 2 - ROJO Giro (4 pts)',
        },
        {
          value: 217,
          hex: '0xD9',
          button: 'F',
          technique: 'puno',
          competitor: 'red',
          points: 1,
          description: 'Juez 2 - ROJO Puño (1 pt)',
        },
      ],
      allButtons: [],
    }

    judge2Control.allButtons = [
      ...judge2Control.blueButtons,
      ...judge2Control.redButtons,
    ]

    // Control del Juez 3 (valores 225-239)
    const judge3Control: JudgeControlConfig = {
      id: 'judge_3',
      name: 'Control Juez 3',
      judgeNumber: 3,
      blueButtons: [
        {
          value: 231,
          hex: '0xE7',
          button: 'A',
          technique: 'cabeza',
          competitor: 'blue',
          points: 3,
          description: 'Juez 3 - AZUL Cabeza (3 pts)',
        },
        {
          value: 227,
          hex: '0xE3',
          button: 'B',
          technique: 'giro',
          competitor: 'blue',
          points: 4,
          description: 'Juez 3 - AZUL Giro (4 pts)',
        },
        {
          value: 235,
          hex: '0xEB',
          button: 'C',
          technique: 'puno',
          competitor: 'blue',
          points: 1,
          description: 'Juez 3 - AZUL Puño (1 pt)',
        },
      ],
      redButtons: [
        {
          value: 229,
          hex: '0xE5',
          button: 'D',
          technique: 'cabeza',
          competitor: 'red',
          points: 3,
          description: 'Juez 3 - ROJO Cabeza (3 pts)',
        },
        {
          value: 225,
          hex: '0xE1',
          button: 'E',
          technique: 'giro',
          competitor: 'red',
          points: 4,
          description: 'Juez 3 - ROJO Giro (4 pts)',
        },
        {
          value: 233,
          hex: '0xE9',
          button: 'F',
          technique: 'puno',
          competitor: 'red',
          points: 1,
          description: 'Juez 3 - ROJO Puño (1 pt)',
        },
      ],
      allButtons: [],
    }

    judge3Control.allButtons = [
      ...judge3Control.blueButtons,
      ...judge3Control.redButtons,
    ]

    // Registrar controles
    this.judgeControls.set('judge_1', judge1Control)
    this.judgeControls.set('judge_2', judge2Control)
    this.judgeControls.set('judge_3', judge3Control)
  }

  /**
   * Identifica el evento de control basado en el valor recibido
   */
  public identifyControl(value: number): ControlEvent | null {
    for (const [controlId, judgeControl] of this.judgeControls) {
      const button = judgeControl.allButtons.find((b) => b.value === value)
      if (button) {
        return {
          controlId,
          buttonValue: value,
          technique: button.technique,
          competitor: button.competitor,
          points: button.points,
          timestamp: new Date(),
          judgeNumber: judgeControl.judgeNumber,
        }
      }
    }
    return null
  }

  /**
   * Obtiene la configuración de un control de juez específico
   */
  public getJudgeControl(judgeId: string): JudgeControlConfig | undefined {
    return this.judgeControls.get(judgeId)
  }

  /**
   * Obtiene todas las configuraciones de controles de jueces
   */
  public getAllJudgeControls(): JudgeControlConfig[] {
    return Array.from(this.judgeControls.values())
  }

  /**
   * Obtiene el mapeo de descripción para un valor específico
   */
  public getButtonDescription(value: number): string {
    const controlEvent = this.identifyControl(value)
    if (controlEvent) {
      for (const judgeControl of this.judgeControls.values()) {
        const button = judgeControl.allButtons.find((b) => b.value === value)
        if (button) {
          return button.description
        }
      }
    }
    return `Valor fuera de rango: ${value}`
  }

  /**
   * Verifica si un valor está en el rango válido de controles
   */
  public isValidControlValue(value: number): boolean {
    return this.identifyControl(value) !== null
  }

  /**
   * Actualiza los puntos de una técnica específica
   */
  public updateTechniquePoints(
    technique: 'cabeza' | 'giro' | 'puno',
    points: number,
  ): void {
    for (const judgeControl of this.judgeControls.values()) {
      judgeControl.allButtons.forEach((button) => {
        if (button.technique === technique) {
          button.points = points
          button.description = button.description.replace(
            /\(\d+ pts?\)/,
            `(${points} pt${points !== 1 ? 's' : ''})`,
          )
        }
      })
    }
  }

  /**
   * Obtiene estadísticas de controles
   */
  public getControlStats() {
    const allButtons = Array.from(this.judgeControls.values()).flatMap(
      (jc) => jc.allButtons,
    )

    return {
      totalJudges: this.judgeControls.size,
      totalButtons: allButtons.length,
      buttonsPerJudge: 6,
      techniques: {
        cabeza: allButtons.filter((b) => b.technique === 'cabeza').length,
        giro: allButtons.filter((b) => b.technique === 'giro').length,
        puno: allButtons.filter((b) => b.technique === 'puno').length,
      },
      competitors: {
        blue: allButtons.filter((b) => b.competitor === 'blue').length,
        red: allButtons.filter((b) => b.competitor === 'red').length,
      },
      pointDistribution: {
        1: allButtons.filter((b) => b.points === 1).length,
        3: allButtons.filter((b) => b.points === 3).length,
        4: allButtons.filter((b) => b.points === 4).length,
      },
    }
  }

  /**
   * Obtiene los botones para un competidor específico de un juez
   */
  public getCompetitorButtons(
    judgeId: string,
    competitor: 'blue' | 'red',
  ): ControlButton[] {
    const judgeControl = this.judgeControls.get(judgeId)
    if (!judgeControl) return []

    return competitor === 'blue'
      ? judgeControl.blueButtons
      : judgeControl.redButtons
  }

  /**
   * Obtiene información detallada de un botón específico
   */
  public getButtonInfo(value: number): ControlButton | null {
    for (const judgeControl of this.judgeControls.values()) {
      const button = judgeControl.allButtons.find((b) => b.value === value)
      if (button) return button
    }
    return null
  }

  /**
   * Obtiene todas las configuraciones de control
   */
  public getAllControlConfigs(): JudgeControlConfig[] {
    return Array.from(this.judgeControls.values())
  }

  /**
   * Actualiza la asignación de control
   */
  public updateControlAssignment(
    judgeId: string,
    config: Partial<JudgeControlConfig>,
  ): boolean {
    const existing = this.judgeControls.get(judgeId)
    if (!existing) return false

    const updated = { ...existing, ...config }
    this.judgeControls.set(judgeId, updated)
    return true
  }
}

// Exportar instancia singleton
export const controlMappingService = ControlMappingService.getInstance()
