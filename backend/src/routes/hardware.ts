import { Router, Request, Response } from 'express'
import { SerialPort } from 'serialport'
import { z } from 'zod'
import { validateRequest } from '../middleware/validateRequest'
import {
  getSerialPortService,
  setSerialPortService,
  getWebSocketService,
  getWTScoringService,
} from '../index'
import { SerialPortService } from '../services/SerialPortService'

const router = Router()

/**
 * @swagger
 * tags:
 *   name: Hardware
 *   description: Gestión de hardware y comunicación con dispositivos DAEDO
 */

// Schema para validar la configuración del puerto serie
const SerialPortConfigSchema = z.object({
  path: z.string().min(1, 'El path del puerto es requerido'),
  baudRate: z
    .number()
    .int()
    .positive('El baud rate debe ser un número positivo'),
  dataBits: z.number().int().min(5).max(8).optional().default(8),
  parity: z.enum(['none', 'even', 'odd']).optional().default('none'),
  stopBits: z.number().int().min(1).max(2).optional().default(1),
})

/**
 * @swagger
 * components:
 *   schemas:
 *     SerialPortInfo:
 *       type: object
 *       properties:
 *         path:
 *           type: string
 *           description: Ruta del puerto serie
 *         manufacturer:
 *           type: string
 *           description: Fabricante del dispositivo
 *         serialNumber:
 *           type: string
 *           description: Número de serie del dispositivo
 *         vendorId:
 *           type: string
 *           description: ID del proveedor
 *         productId:
 *           type: string
 *           description: ID del producto
 *         friendlyName:
 *           type: string
 *           description: Nombre descriptivo del puerto
 *
 *     SerialPortConfig:
 *       type: object
 *       required:
 *         - path
 *         - baudRate
 *       properties:
 *         path:
 *           type: string
 *           description: Ruta del puerto serie
 *         baudRate:
 *           type: integer
 *           description: Velocidad de baudios
 *         dataBits:
 *           type: integer
 *           minimum: 5
 *           maximum: 8
 *           default: 8
 *         parity:
 *           type: string
 *           enum: [none, even, odd]
 *           default: none
 *         stopBits:
 *           type: integer
 *           minimum: 1
 *           maximum: 2
 *           default: 1
 *
 *     SerialPortStatus:
 *       type: object
 *       properties:
 *         connected:
 *           type: boolean
 *         port:
 *           type: string
 *         baudRate:
 *           type: integer
 *         lastActivity:
 *           type: string
 *           format: date-time
 *         bytesReceived:
 *           type: integer
 *         error:
 *           type: string
 */

/**
 * @swagger
 * tags:
 *   name: Hardware
 *   description: Gestión de hardware y dispositivos seriales
 */

/**
 * @swagger
 * /api/hardware/serial-ports:
 *   get:
 *     summary: Listar puertos serie disponibles
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Lista de puertos serie disponibles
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
 *                     $ref: '#/components/schemas/SerialPortInfo'
 *                 message:
 *                   type: string
 *       500:
 *         description: Error del servidor
 */
/**
 * @swagger
 * /api/hardware/serial-ports:
 *   get:
 *     summary: Listar puertos serie disponibles
 *     description: Retorna una lista de todos los puertos serie disponibles en el sistema
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Lista de puertos serie obtenida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 ports:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/SerialPortInfo'
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/serial-ports', async (req: Request, res: Response) => {
  try {
    const ports = await SerialPort.list()

    // Filtrar solo puertos USB relevantes y agregar información descriptiva
    const availablePorts = ports
      .filter(
        (port) =>
          port.path.includes('usb') ||
          port.path.includes('tty.') ||
          port.path.includes('cu.') ||
          port.manufacturer,
      )
      .map((port) => ({
        path: port.path,
        manufacturer: port.manufacturer || 'Desconocido',
        serialNumber: port.serialNumber || 'N/A',
        vendorId: port.vendorId || 'N/A',
        productId: port.productId || 'N/A',
        friendlyName: `${port.path} ${
          port.manufacturer ? `(${port.manufacturer})` : ''
        }`,
      }))

    res.json({
      success: true,
      data: availablePorts,
      message: `Se encontraron ${availablePorts.length} puertos disponibles`,
    })
  } catch (error) {
    console.error('Error listing serial ports:', error)
    res.status(500).json({
      success: false,
      message: 'Error al listar puertos serie',
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/hardware/serial-status:
 *   get:
 *     summary: Obtener estado actual del puerto serie
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Estado actual del puerto serie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/SerialPortStatus'
 */
router.get(
  '/serial-status',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const serialPortService = getSerialPortService()

      if (!serialPortService) {
        res.json({
          success: true,
          data: {
            connected: false,
            port: null,
            baudRate: null,
            lastActivity: null,
            bytesReceived: 0,
            error: 'Servicio no inicializado',
          },
        })
        return
      }

      const status = serialPortService.getStatus()

      res.json({
        success: true,
        data: status,
      })
    } catch (error) {
      console.error('Error getting serial status:', error)
      res.status(500).json({
        success: false,
        message: 'Error al obtener estado del puerto serie',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
)

/**
 * @swagger
 * /api/hardware/serial-connect:
 *   post:
 *     summary: Conectar a un puerto serie específico
 *     tags: [Hardware]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SerialPortConfig'
 *     responses:
 *       200:
 *         description: Conexión establecida exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/SerialPortStatus'
 *       400:
 *         description: Datos de configuración inválidos
 *       500:
 *         description: Error de conexión
 */
router.post(
  '/serial-connect',
  validateRequest(SerialPortConfigSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        path,
        baudRate,
        dataBits = 8,
        parity = 'none',
        stopBits = 1,
      } = req.body

      // Obtener servicios necesarios
      const webSocketService = getWebSocketService()
      const wtScoringService = getWTScoringService()

      if (!webSocketService || !wtScoringService) {
        res.status(500).json({
          success: false,
          message: 'Servicios requeridos no están disponibles',
        })
        return
      }

      // Desconectar puerto actual si existe
      const currentService = getSerialPortService()
      if (currentService) {
        currentService.disconnect()
      }

      // Crear nueva instancia del servicio
      const newSerialPortService = new SerialPortService(
        webSocketService,
        wtScoringService,
      )

      // Configurar el nuevo puerto
      await newSerialPortService.connect({
        path,
        baudRate,
        dataBits,
        parity: parity as 'none' | 'even' | 'odd',
        stopBits,
      })

      // Actualizar la instancia global
      setSerialPortService(newSerialPortService)

      // Actualizar variables de entorno para persistencia
      process.env.SERIAL_PORT_PATH = path
      process.env.SERIAL_BAUD_RATE = baudRate.toString()

      const status = newSerialPortService.getStatus()

      res.json({
        success: true,
        message: `Conectado exitosamente al puerto ${path}`,
        data: status,
      })

      // Enviar evento WebSocket
      webSocketService.broadcast('serial-connected', {
        port: path,
        baudRate,
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      console.error('Error connecting to serial port:', error)
      res.status(500).json({
        success: false,
        message: 'Error al conectar con el puerto serie',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
)

/**
 * @swagger
 * /api/hardware/serial-disconnect:
 *   post:
 *     summary: Desconectar del puerto serie actual
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Desconectado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Error al desconectar
 */
router.post(
  '/serial-disconnect',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const serialPortService = getSerialPortService()

      if (!serialPortService) {
        res.json({
          success: true,
          message: 'No hay conexión activa',
        })
        return
      }

      serialPortService.disconnect()
      setSerialPortService(null)

      res.json({
        success: true,
        message: 'Desconectado exitosamente del puerto serie',
      })

      // Enviar evento WebSocket
      const webSocketService = getWebSocketService()
      if (webSocketService) {
        webSocketService.broadcast('serial-disconnected', {
          timestamp: new Date().toISOString(),
        })
      }
    } catch (error) {
      console.error('Error disconnecting serial port:', error)
      res.status(500).json({
        success: false,
        message: 'Error al desconectar del puerto serie',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
)

/**
 * @swagger
 * /api/hardware/serial-test:
 *   post:
 *     summary: Enviar datos de prueba al puerto serie
 *     tags: [Hardware]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               data:
 *                 type: string
 *                 description: Datos a enviar (en formato hex)
 *     responses:
 *       200:
 *         description: Datos enviados exitosamente
 *       400:
 *         description: No hay conexión activa
 *       500:
 *         description: Error al enviar datos
 */
router.post(
  '/serial-test',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { data } = req.body || {}
      // Usar datos de prueba por defecto si no se proporcionan
      const testData = data || 'TEST_CONNECTION\r\n'

      console.log('Sending test data:', testData) // Debug log

      const serialPortService = getSerialPortService()

      if (!serialPortService) {
        res.status(400).json({
          success: false,
          message: 'No hay conexión serie activa',
        })
        return
      }

      const result = await serialPortService.sendTestData(testData)

      res.json({
        success: true,
        message: 'Datos de prueba enviados exitosamente',
        data: {
          ...result,
          dataSent: testData,
        },
      })
    } catch (error) {
      console.error('Error sending test data:', error)
      res.status(500).json({
        success: false,
        message: 'Error al enviar datos de prueba',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
)

// Mantener rutas existentes para compatibilidad
/**
 * @swagger
 * /api/hardware/status:
 *   get:
 *     summary: Estado del puerto serial (legacy)
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Estado del puerto serial
 */
router.get(
  '/status',
  async (req: Request, res: Response): Promise<void> => {
    const serialPortService = getSerialPortService()
    res.json({
      connected: serialPortService
        ? serialPortService.getStatus().connected
        : false,
      message: 'Legacy endpoint - use /serial-status for detailed info',
    })
  },
)

/**
 * @swagger
 * /api/hardware/send:
 *   post:
 *     summary: Enviar comando al puerto serial (legacy)
 *     tags: [Hardware]
 *     responses:
 *       200:
 *         description: Comando enviado
 */
router.post(
  '/send',
  async (req: Request, res: Response): Promise<void> => {
    res.json({ message: 'Legacy endpoint - use /serial-test for testing' })
  },
)

export default router
