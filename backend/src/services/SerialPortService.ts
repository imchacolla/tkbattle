import { SerialPort } from 'serialport'
import { ReadlineParser } from '@serialport/parser-readline'
import { WebSocketService } from './WebSocketService'
import { controlMappingService, ControlEvent } from './ControlMappingService'
import { getMatchManagementService } from './MatchManagementService'
import WTScoringService from './WTScoringService'

export class SerialPortService {
  private port: SerialPort | null = null
  private parser: ReadlineParser | null = null
  private webSocketService: WebSocketService
  private wtScoringService: WTScoringService | null = null
  private connectionStatus = {
    connected: false,
    port: null as string | null,
    baudRate: null as number | null,
    lastActivity: null as Date | null,
    bytesReceived: 0,
    error: null as string | null,
  }

  constructor(
    webSocketService: WebSocketService,
    wtScoringService?: WTScoringService,
  ) {
    this.webSocketService = webSocketService
    this.wtScoringService = wtScoringService || null
  }

  setWTScoringService(wtScoringService: WTScoringService) {
    this.wtScoringService = wtScoringService
  }

  async initialize(): Promise<void> {
    try {
      const portPath =
        process.env.SERIAL_PORT_PATH || '/dev/tty.usbserial-14430'
      const baudRate = parseInt(process.env.SERIAL_BAUD_RATE || '19200')

      console.log(`🔌 Intentando conectar al puerto serie: ${portPath}`)
      console.log(`⚙️  Configuración: ${baudRate} baud, 8N1`)

      this.port = new SerialPort({
        path: portPath,
        baudRate: baudRate,
        dataBits: 8,
        parity: 'none',
        stopBits: 1,
        autoOpen: false,
      })

      // ESCUCHAR DATOS RAW DIRECTAMENTE - SIN PARSER
      this.port.on('data', (rawData) => {
        console.log(`🔥 RAW DATA DETECTADO!`)
        console.log(`📡 Hex: ${rawData.toString('hex')}`)
        console.log(`📡 ASCII: "${rawData.toString('ascii')}"`)
        console.log(`📡 Decimal: [${Array.from(rawData).join(', ')}]`)
        console.log(`📡 Length: ${rawData.length} bytes`)
        console.log('─'.repeat(50))

        // Procesar cada byte
        for (let i = 0; i < rawData.length; i++) {
          const valor = rawData[i]
          this.processControlValue(valor)
        }
      })

      // Configurar parser también por si acaso
      this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\n' }))
      this.parser.on('data', (data) => {
        console.log(`📝 PARSED DATA: "${data}"`)
        this.processSerialData(data.toString().trim())
      })

      // Eventos del puerto
      this.port.on('open', () => {
        console.log('✅ Puerto serie conectado exitosamente')
        console.log('🎮 ¡PRESIONA BOTONES DEL CONTROL AHORA!')
        this.webSocketService.broadcast('hardware_connected', {
          message: '🔌 Control de taekwondo conectado',
          port: portPath,
          baudRate,
          timestamp: new Date(),
        })
      })

      this.port.on('error', (error) => {
        console.error('❌ Error en puerto serie:', error.message)
        this.webSocketService.broadcast('hardware_error', {
          message: '❌ Error en hardware',
          error: error.message,
          timestamp: new Date(),
        })
      })

      this.port.on('close', () => {
        console.log('🔌 Puerto serie desconectado')
        this.webSocketService.broadcast('hardware_disconnected', {
          message: '🔌 Control desconectado',
          timestamp: new Date(),
        })
      })

      // Abrir puerto
      await new Promise<void>((resolve, reject) => {
        this.port!.open((error) => {
          if (error) {
            reject(error)
          } else {
            resolve()
          }
        })
      })
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error'
      console.error('❌ Error al inicializar puerto serie:', errorMessage)
      throw error
    }
  }

  private async processControlValue(valor: number): Promise<void> {
    try {
      // Usar el servicio centralizado para identificar el control
      const controlEvent = controlMappingService.identifyControl(valor)

      if (!controlEvent) {
        // Manejar valores especiales
        if (valor === 0) {
          console.log('🔄 Estado inactivo - botón liberado')
          this.webSocketService.broadcast('hardware_event', {
            message: '🔄 Estado inactivo - botón liberado',
            data: { type: 'hardware', value: valor, action: 'liberado' },
            timestamp: new Date(),
          })
        } else {
          // Valor no reconocido
          console.log(
            `🔍 Valor no reconocido: ${valor} (0x${valor
              .toString(16)
              .padStart(2, '0')})`,
          )
          this.webSocketService.broadcast('hardware_event', {
            message: `🔍 Valor no reconocido: ${valor}`,
            data: {
              type: 'unknown',
              value: valor,
              hex: `0x${valor.toString(16).padStart(2, '0')}`,
            },
            timestamp: new Date(),
          })
        }
        return
      }

      // Procesar el evento a través del servicio de gestión de combates
      await getMatchManagementService().processControlEvent(valor)

      // Si hay un servicio WT disponible, procesar también con consenso de jueces
      if (this.wtScoringService) {
        try {
          console.log('🥋 Procesando evento WT con consenso de jueces...')
          // Para WT scoring, necesitamos un matchId válido y el valor hex
          const currentMatchId = 1 // TODO: Obtener del contexto del combate actual
          const hexValue = `0x${valor.toString(16).padStart(2, '0')}`

          await this.wtScoringService.processButtonPress(
            currentMatchId,
            hexValue,
          )
        } catch (wtError) {
          console.error('❌ Error en procesamiento WT:', wtError)
        }
      }

      // Obtener descripción del botón
      const description = controlMappingService.getButtonDescription(valor)

      console.log(`🥋 CONTROL DETECTADO: ${description}`)
      console.log(`   ├─ Control: ${controlEvent.controlId}`)
      console.log(`   ├─ Técnica: ${controlEvent.technique}`)
      console.log(`   ├─ Competidor: ${controlEvent.competitor.toUpperCase()}`)
      console.log(
        `   └─ Valor: ${valor} (0x${valor.toString(16).padStart(2, '0')})`,
      )

      // Emitir eventos por WebSocket para el frontend
      this.webSocketService.broadcast('hardware_event', {
        message: `🥋 ${description}`,
        data: {
          type: 'control',
          controlId: controlEvent.controlId,
          technique: controlEvent.technique,
          competitor: controlEvent.competitor,
          points: controlEvent.points,
          value: valor,
          hex: `0x${valor.toString(16).padStart(2, '0')}`,
          timestamp: controlEvent.timestamp,
        },
        timestamp: new Date(),
      })

      // Evento específico para compatibilidad con frontend existente
      this.webSocketService.broadcast('control_event', {
        control: `Control ${controlEvent.controlId.split('_')[1]}`,
        value: valor,
        action: `${controlEvent.technique} presionado`,
        competitor: controlEvent.competitor,
        timestamp: controlEvent.timestamp,
      })
    } catch (error) {
      console.error('❌ Error procesando evento de control:', error)
    }
  }

  private async processSerialData(data: string): Promise<void> {
    try {
      console.log(`📝 PROCESSED STRING: "${data}"`)

      // Verificar si es un número
      const valor = parseInt(data)
      if (isNaN(valor)) {
        console.log(`⚠️  Dato no numérico ignorado: "${data}"`)
        return
      }

      await this.processControlValue(valor)
    } catch (error) {
      console.error('❌ Error procesando datos del control:', error)
    }
  }

  disconnect(): void {
    if (this.port && this.port.isOpen) {
      this.port.close()
      console.log('🔌 Puerto serie cerrado')
    }
  }

  async listAvailablePorts(): Promise<any[]> {
    try {
      const ports = await SerialPort.list()
      return ports.filter(
        (port) =>
          port.path.includes('usb') ||
          port.path.includes('serial') ||
          port.path.includes('cu.'),
      )
    } catch (error) {
      console.error('Error listando puertos:', error)
      return []
    }
  }

  // Nuevo método para conectar con configuración específica
  async connect(config: {
    path: string
    baudRate: number
    dataBits?: number
    parity?: 'none' | 'even' | 'odd'
    stopBits?: number
  }): Promise<void> {
    try {
      // Cerrar conexión actual si existe
      this.disconnect()

      console.log(`🔌 Conectando al puerto serie: ${config.path}`)
      console.log(
        `⚙️  Configuración: ${config.baudRate} baud, ${config.dataBits || 8}${
          config.parity?.charAt(0).toUpperCase() || 'N'
        }${config.stopBits || 1}`,
      )

      this.port = new SerialPort({
        path: config.path,
        baudRate: config.baudRate,
        dataBits: (config.dataBits as 5 | 6 | 7 | 8) || 8,
        parity: config.parity || 'none',
        stopBits: (config.stopBits as 1 | 2) || 1,
        autoOpen: false,
      })

      // Configurar eventos antes de abrir
      this.setupPortEvents()

      // Abrir puerto
      await new Promise<void>((resolve, reject) => {
        this.port!.open((err) => {
          if (err) {
            reject(err)
          } else {
            resolve()
          }
        })
      })

      // Actualizar estado
      this.connectionStatus = {
        connected: true,
        port: config.path,
        baudRate: config.baudRate,
        lastActivity: new Date(),
        bytesReceived: 0,
        error: null,
      }

      console.log('✅ Puerto serie conectado exitosamente')
      console.log('🎮 ¡PRESIONA BOTONES DEL CONTROL AHORA!')
    } catch (error) {
      this.connectionStatus.error =
        error instanceof Error ? error.message : 'Error desconocido'
      this.connectionStatus.connected = false
      throw error
    }
  }

  // Configurar eventos del puerto
  private setupPortEvents(): void {
    if (!this.port) return

    // ESCUCHAR DATOS RAW DIRECTAMENTE - SIN PARSER
    this.port.on('data', (rawData) => {
      this.connectionStatus.bytesReceived += rawData.length
      this.connectionStatus.lastActivity = new Date()

      console.log(`🔥 RAW DATA DETECTADO!`)
      console.log(`📡 Hex: ${rawData.toString('hex')}`)
      console.log(`📡 ASCII: "${rawData.toString('ascii')}"`)
      console.log(`📡 Decimal: [${Array.from(rawData).join(', ')}]`)
      console.log(`📡 Length: ${rawData.length} bytes`)

      // Procesar cada byte individualmente
      for (const byte of rawData) {
        this.processControlValue(byte).catch(console.error)
      }
    })

    this.port.on('open', () => {
      console.log('🔌 Puerto serie abierto')
      this.connectionStatus.connected = true
      this.connectionStatus.error = null
    })

    this.port.on('close', () => {
      console.log('🔌 Puerto serie cerrado')
      this.connectionStatus.connected = false
    })

    this.port.on('error', (err) => {
      console.error('❌ Error en puerto serie:', err)
      this.connectionStatus.error = err.message
      this.connectionStatus.connected = false
    })
  }

  // Obtener estado actual de la conexión
  getStatus() {
    return {
      ...this.connectionStatus,
      lastActivity: this.connectionStatus.lastActivity?.toISOString() || null,
    }
  }

  // Enviar datos de prueba
  async sendTestData(data: string): Promise<any> {
    if (!this.port || !this.port.isOpen) {
      throw new Error('Puerto serie no está conectado')
    }

    // Validar que data no sea undefined o null
    if (!data || typeof data !== 'string') {
      throw new Error('Los datos deben ser una cadena de texto válida')
    }

    return new Promise((resolve, reject) => {
      this.port!.write(data, (err) => {
        if (err) {
          reject(err)
        } else {
          resolve({
            sent: data,
            timestamp: new Date().toISOString(),
          })
        }
      })
    })
  }
}
