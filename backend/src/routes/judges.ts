import { Router } from 'express'
import { PrismaClient } from '@prisma/client'

const router = Router()
const prisma = new PrismaClient()

/**
 * @swagger
 * tags:
 *   name: Judges
 *   description: Gestión del sistema de jueces para combates de taekwondo con controles DAEDO
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Judge:
 *       type: object
 *       required:
 *         - name
 *         - level
 *         - certification
 *       properties:
 *         id:
 *           type: integer
 *           description: ID único del juez
 *         name:
 *           type: string
 *           description: Nombre completo del juez
 *           example: "Carlos Mendoza"
 *         level:
 *           type: string
 *           description: Nivel del juez
 *           enum: [Internacional, Nacional, Regional]
 *           example: "Internacional"
 *         certification:
 *           type: string
 *           description: Certificación del juez
 *           example: "A1"
 *         experience:
 *           type: integer
 *           description: Años de experiencia
 *           example: 15
 *         specialization:
 *           type: string
 *           description: Especialización del juez
 *           example: "Taekwondo"
 *         isActive:
 *           type: boolean
 *           description: Estado activo del juez
 *           example: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de creación
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de última actualización
 *
 *     JudgeConfiguration:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: ID de la configuración
 *         hasConfiguration:
 *           type: boolean
 *           description: Indica si existe configuración activa
 *         judges:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               judgeId:
 *                 type: string
 *                 description: ID del juez
 *               name:
 *                 type: string
 *                 description: Nombre del juez
 *               position:
 *                 type: string
 *                 description: Posición del juez
 *                 enum: [Izquierda, Centro, Derecha]
 *               controlRange:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Rango de controles asignados [min, max]
 *                 example: [193, 203]
 *         tournament:
 *           type: string
 *           description: Nombre del torneo
 *         category:
 *           type: string
 *           description: Categoría del combate
 *         scoringMode:
 *           type: string
 *           enum: [ELECTRONIC, MANUAL, HYBRID]
 *           description: Modo de puntuación
 *         competitionLevel:
 *           type: string
 *           enum: [INTERNACIONAL, NACIONAL, REGIONAL]
 *           description: Nivel de competición
 *         configuredAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de configuración
 *         isActive:
 *           type: boolean
 *           description: Estado activo de la configuración
 *
 *     JudgeConfigureRequest:
 *       type: object
 *       required:
 *         - judge1
 *         - judge2
 *         - judge3
 *       properties:
 *         judge1:
 *           $ref: '#/components/schemas/JudgeAssignment'
 *         judge2:
 *           $ref: '#/components/schemas/JudgeAssignment'
 *         judge3:
 *           $ref: '#/components/schemas/JudgeAssignment'
 *         tournament:
 *           type: string
 *           description: Nombre del torneo
 *           example: "Campeonato Nacional 2025"
 *         category:
 *           type: string
 *           description: Categoría del combate
 *           example: "Senior -80kg"
 *         scoringMode:
 *           type: string
 *           enum: [ELECTRONIC, MANUAL, HYBRID]
 *           default: ELECTRONIC
 *         competitionLevel:
 *           type: string
 *           enum: [INTERNACIONAL, NACIONAL, REGIONAL]
 *           default: REGIONAL
 *
 *     JudgeAssignment:
 *       type: object
 *       required:
 *         - judgeId
 *         - name
 *         - position
 *         - controlRange
 *       properties:
 *         judgeId:
 *           type: string
 *           description: ID del juez
 *           example: "1"
 *         name:
 *           type: string
 *           description: Nombre del juez
 *           example: "Carlos Mendoza"
 *         position:
 *           type: string
 *           description: Posición del juez
 *           enum: [Izquierda, Centro, Derecha]
 *           example: "Izquierda"
 *         controlRange:
 *           type: array
 *           items:
 *             type: integer
 *           description: Rango de controles DAEDO [min, max]
 *           example: [193, 203]
 *         level:
 *           type: string
 *           description: Nivel del juez
 *         certification:
 *           type: string
 *           description: Certificación del juez
 *
 *     CreateJudgeRequest:
 *       type: object
 *       required:
 *         - name
 *         - level
 *       properties:
 *         name:
 *           type: string
 *           description: Nombre completo del juez
 *           example: "Carlos Mendoza"
 *         level:
 *           type: string
 *           description: Nivel del juez
 *           enum: [Internacional, Nacional, Regional]
 *           example: "Internacional"
 *         certification:
 *           type: string
 *           description: Certificación del juez
 *           example: "A1"
 *         experience:
 *           type: integer
 *           minimum: 0
 *           description: Años de experiencia
 *           example: 15
 *         specialization:
 *           type: string
 *           description: Especialización del juez
 *           default: "Taekwondo"
 *           example: "Taekwondo"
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
 */

/**
 * @swagger
 * /api/combat/judges/configure:
 *   post:
 *     summary: Configurar sistema de jueces para combate
 *     description: Configura los 3 jueces necesarios para un combate, asignándolos a rangos específicos de controles DAEDO
 *     tags: [Judges]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/JudgeConfigureRequest'
 *           example:
 *             judge1:
 *               judgeId: "1"
 *               name: "Carlos Mendoza"
 *               position: "Izquierda"
 *               controlRange: [193, 203]
 *               level: "Internacional"
 *               certification: "A1"
 *             judge2:
 *               judgeId: "2"
 *               name: "Ana Rodriguez"
 *               position: "Centro"
 *               controlRange: [209, 219]
 *               level: "Nacional"
 *               certification: "A2"
 *             judge3:
 *               judgeId: "3"
 *               name: "Miguel Santos"
 *               position: "Derecha"
 *               controlRange: [225, 235]
 *               level: "Regional"
 *               certification: "B1"
 *             tournament: "Campeonato Nacional 2025"
 *             category: "Senior -80kg"
 *             scoringMode: "ELECTRONIC"
 *             competitionLevel: "NACIONAL"
 *     responses:
 *       201:
 *         description: Configuración creada exitosamente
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
 *                         configuration:
 *                           $ref: '#/components/schemas/JudgeConfiguration'
 *                         judges:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Judge'
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             example:
 *               success: false
 *               message: "Los jueces no pueden repetirse"
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/configure', async (req, res) => {
  try {
    const {
      judge1,
      judge2,
      judge3,
      scoringMode = 'ELECTRONIC',
      competitionLevel = 'REGIONAL',
      tournament = 'Sin especificar',
      category = 'Sin especificar',
    } = req.body

    // Validar que los jueces no se repitan
    const judgeIds = [judge1.judgeId, judge2.judgeId, judge3.judgeId]
    if (new Set(judgeIds).size !== 3) {
      return res.status(400).json({
        success: false,
        message: 'Los jueces no pueden repetirse',
      })
    }

    // Marcar configuración existente como inactiva
    await prisma.judgeConfiguration.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    // Crear o buscar jueces en la base de datos
    const judgeRecords: Array<{
      id: number
      name: string
      level: string
      certification: string
      experience: number
      specialization: string
    }> = []

    for (const judgeData of [judge1, judge2, judge3]) {
      let judgeRecord = await prisma.judge.findFirst({
        where: { name: judgeData.name },
      })

      if (!judgeRecord) {
        judgeRecord = await prisma.judge.create({
          data: {
            name: judgeData.name,
            level: judgeData.level || 'Regional',
            certification: judgeData.certification || 'B1',
            experience: judgeData.experience || 0,
            specialization: judgeData.specialization || 'Taekwondo',
          },
        })
      }

      judgeRecords.push(judgeRecord)
    }

    const configData = {
      judge1Id: judgeRecords[0].id,
      judge1Name: judgeRecords[0].name,
      judge1Position: judge1.position,
      judge1ControlMin: judge1.controlRange[0],
      judge1ControlMax: judge1.controlRange[1],

      judge2Id: judgeRecords[1].id,
      judge2Name: judgeRecords[1].name,
      judge2Position: judge2.position,
      judge2ControlMin: judge2.controlRange[0],
      judge2ControlMax: judge2.controlRange[1],

      judge3Id: judgeRecords[2].id,
      judge3Name: judgeRecords[2].name,
      judge3Position: judge3.position,
      judge3ControlMin: judge3.controlRange[0],
      judge3ControlMax: judge3.controlRange[1],

      scoringMode,
      competitionLevel,
      tournament,
      category,
      isActive: true,
      configuredAt: new Date(),
    }

    // Crear nueva configuración
    const judgeConfig = await prisma.judgeConfiguration.create({
      data: configData,
    })

    return res.json({
      success: true,
      message: 'Configuración de jueces guardada exitosamente',
      data: {
        configuration: judgeConfig,
        judges: judgeRecords,
      },
    })
  } catch (error) {
    console.error('Error saving judge configuration:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor al guardar configuración de jueces',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/combat/judges/configuration:
 *   get:
 *     summary: Obtener configuración actual de jueces
 *     description: Retorna la configuración activa de jueces con sus asignaciones y rangos de controles DAEDO
 *     tags: [Judges]
 *     responses:
 *       200:
 *         description: Configuración obtenida exitosamente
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
 *                         hasConfiguration:
 *                           type: boolean
 *                           description: Indica si existe configuración activa
 *                         configurationId:
 *                           type: integer
 *                           description: ID de la configuración activa
 *                         judges:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               judgeId:
 *                                 type: string
 *                                 description: ID del juez
 *                               name:
 *                                 type: string
 *                                 description: Nombre del juez
 *                               position:
 *                                 type: string
 *                                 description: Posición del juez
 *                               controlRange:
 *                                 type: array
 *                                 items:
 *                                   type: integer
 *                                 description: Rango de controles [min, max]
 *                         tournament:
 *                           type: string
 *                           description: Nombre del torneo
 *                         category:
 *                           type: string
 *                           description: Categoría del combate
 *                         scoringMode:
 *                           type: string
 *                           description: Modo de puntuación
 *                         competitionLevel:
 *                           type: string
 *                           description: Nivel de competición
 *                         configuredAt:
 *                           type: string
 *                           format: date-time
 *                           description: Fecha de configuración
 *                         isActive:
 *                           type: boolean
 *                           description: Estado activo
 *             examples:
 *               withConfiguration:
 *                 summary: Con configuración activa
 *                 value:
 *                   success: true
 *                   data:
 *                     hasConfiguration: true
 *                     configurationId: 1
 *                     judges:
 *                       - judgeId: "1"
 *                         name: "Carlos Mendoza"
 *                         position: "Izquierda"
 *                         controlRange: [193, 203]
 *                       - judgeId: "2"
 *                         name: "Ana Rodriguez"
 *                         position: "Centro"
 *                         controlRange: [209, 219]
 *                       - judgeId: "3"
 *                         name: "Miguel Santos"
 *                         position: "Derecha"
 *                         controlRange: [225, 235]
 *                     tournament: "Campeonato Nacional 2025"
 *                     category: "Senior -80kg"
 *                     scoringMode: "ELECTRONIC"
 *                     competitionLevel: "NACIONAL"
 *               noConfiguration:
 *                 summary: Sin configuración activa
 *                 value:
 *                   success: true
 *                   data:
 *                     hasConfiguration: false
 *                     message: "No hay configuración activa de jueces"
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/configuration', async (req, res) => {
  try {
    const judgeConfig = await prisma.judgeConfiguration.findFirst({
      where: { isActive: true },
    })

    if (!judgeConfig) {
      return res.json({
        success: true,
        data: {
          hasConfiguration: false,
          message: 'No hay configuración activa de jueces',
        },
      })
    }

    // Obtener información de los jueces por separado
    const judge1 = await prisma.judge.findUnique({
      where: { id: judgeConfig.judge1Id },
    })
    const judge2 = await prisma.judge.findUnique({
      where: { id: judgeConfig.judge2Id },
    })
    const judge3 = await prisma.judge.findUnique({
      where: { id: judgeConfig.judge3Id },
    })

    const response = {
      hasConfiguration: true,
      configurationId: judgeConfig.id,
      judges: [
        {
          judgeId: judgeConfig.judge1Id.toString(),
          name: judge1?.name || 'Juez 1',
          position: judgeConfig.judge1Position,
          controlRange: [
            judgeConfig.judge1ControlMin,
            judgeConfig.judge1ControlMax,
          ],
        },
        {
          judgeId: judgeConfig.judge2Id.toString(),
          name: judge2?.name || 'Juez 2',
          position: judgeConfig.judge2Position,
          controlRange: [
            judgeConfig.judge2ControlMin,
            judgeConfig.judge2ControlMax,
          ],
        },
        {
          judgeId: judgeConfig.judge3Id.toString(),
          name: judge3?.name || 'Juez 3',
          position: judgeConfig.judge3Position,
          controlRange: [
            judgeConfig.judge3ControlMin,
            judgeConfig.judge3ControlMax,
          ],
        },
      ],
      scoringMode: judgeConfig.scoringMode,
      competitionLevel: judgeConfig.competitionLevel,
      tournament: judgeConfig.tournament,
      category: judgeConfig.category,
      configuredAt: judgeConfig.configuredAt,
      isActive: judgeConfig.isActive,
    }

    return res.json({
      success: true,
      data: response,
    })
  } catch (error) {
    console.error('Error fetching judge configuration:', error)
    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/combat/judges/available:
 *   get:
 *     summary: Obtener lista de jueces disponibles
 *     description: Retorna todos los jueces activos disponibles para asignación en combates
 *     tags: [Judges]
 *     responses:
 *       200:
 *         description: Lista de jueces obtenida exitosamente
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
 *                         judges:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               value:
 *                                 type: string
 *                                 description: ID del juez como string
 *                               label:
 *                                 type: string
 *                                 description: Etiqueta para mostrar (nombre y nivel)
 *                               id:
 *                                 type: integer
 *                                 description: ID numérico del juez
 *                               name:
 *                                 type: string
 *                                 description: Nombre del juez
 *                               level:
 *                                 type: string
 *                                 description: Nivel del juez
 *                               certification:
 *                                 type: string
 *                                 description: Certificación del juez
 *                               experience:
 *                                 type: integer
 *                                 description: Años de experiencia
 *                         count:
 *                           type: integer
 *                           description: Número total de jueces disponibles
 *             example:
 *               success: true
 *               data:
 *                 judges:
 *                   - value: "1"
 *                     label: "Carlos Mendoza (Internacional)"
 *                     id: 1
 *                     name: "Carlos Mendoza"
 *                     level: "Internacional"
 *                     certification: "A1"
 *                     experience: 15
 *                   - value: "2"
 *                     label: "Ana Rodriguez (Nacional)"
 *                     id: 2
 *                     name: "Ana Rodriguez"
 *                     level: "Nacional"
 *                     certification: "A2"
 *                     experience: 10
 *                 count: 2
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.get('/available', async (req, res) => {
  try {
    const judges = await prisma.judge.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    })

    const judgeOptions = judges.map((judge) => ({
      value: judge.id.toString(),
      label: `${judge.name} (${judge.level})`,
      id: judge.id,
      name: judge.name,
      level: judge.level,
      certification: judge.certification,
      experience: judge.experience,
    }))

    return res.json({
      success: true,
      data: {
        judges: judgeOptions,
        count: judges.length,
      },
    })
  } catch (error) {
    console.error('Error fetching available judges:', error)
    return res.status(500).json({
      success: false,
      message: 'Error al obtener jueces disponibles',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/combat/judges/create:
 *   post:
 *     summary: Crear un nuevo juez
 *     description: Registra un nuevo juez en el sistema con toda su información profesional
 *     tags: [Judges]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateJudgeRequest'
 *           example:
 *             name: "Carlos Mendoza"
 *             level: "Internacional"
 *             certification: "A1"
 *             experience: 15
 *             specialization: "Taekwondo"
 *     responses:
 *       200:
 *         description: Juez creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Judge'
 *             example:
 *               success: true
 *               message: "Juez creado exitosamente"
 *               data:
 *                 id: 1
 *                 name: "Carlos Mendoza"
 *                 level: "Internacional"
 *                 certification: "A1"
 *                 experience: 15
 *                 specialization: "Taekwondo"
 *                 isActive: true
 *                 createdAt: "2025-01-01T12:00:00.000Z"
 *                 updatedAt: "2025-01-01T12:00:00.000Z"
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             examples:
 *               missingFields:
 *                 summary: Campos requeridos faltantes
 *                 value:
 *                   success: false
 *                   message: "Nombre y nivel son requeridos"
 *               duplicateName:
 *                 summary: Nombre duplicado
 *                 value:
 *                   success: false
 *                   message: "Ya existe un juez con ese nombre"
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/create', async (req, res) => {
  try {
    const { name, level, certification, experience, specialization } = req.body

    if (!name || !level) {
      return res.status(400).json({
        success: false,
        message: 'Nombre y nivel son requeridos',
      })
    }

    // Verificar si ya existe un juez con el mismo nombre
    const existingJudge = await prisma.judge.findFirst({
      where: { name },
    })

    if (existingJudge) {
      return res.status(400).json({
        success: false,
        message: 'Ya existe un juez con ese nombre',
      })
    }

    const newJudge = await prisma.judge.create({
      data: {
        name,
        level,
        certification: certification || 'B1',
        experience: experience || 0,
        specialization: specialization || 'Taekwondo',
      },
    })

    return res.json({
      success: true,
      message: 'Juez creado exitosamente',
      data: newJudge,
    })
  } catch (error) {
    console.error('Error creating judge:', error)
    return res.status(500).json({
      success: false,
      message: 'Error al crear juez',
      error: (error as Error).message,
    })
  }
})

/**
 * @swagger
 * /api/combat/judges/set-config:
 *   post:
 *     summary: Establecer configuración activa
 *     description: Activa una configuración específica de jueces y desactiva las demás
 *     tags: [Judges]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - configurationId
 *             properties:
 *               configurationId:
 *                 type: integer
 *                 description: ID de la configuración a activar
 *                 example: 1
 *           example:
 *             configurationId: 1
 *     responses:
 *       200:
 *         description: Configuración activada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/JudgeConfiguration'
 *             example:
 *               success: true
 *               message: "Configuración activada exitosamente"
 *               data:
 *                 id: 1
 *                 judge1Id: 1
 *                 judge1Name: "Carlos Mendoza"
 *                 judge1Position: "Izquierda"
 *                 judge1ControlMin: 193
 *                 judge1ControlMax: 203
 *                 judge2Id: 2
 *                 judge2Name: "Ana Rodriguez"
 *                 judge2Position: "Centro"
 *                 judge2ControlMin: 209
 *                 judge2ControlMax: 219
 *                 judge3Id: 3
 *                 judge3Name: "Miguel Santos"
 *                 judge3Position: "Derecha"
 *                 judge3ControlMin: 225
 *                 judge3ControlMax: 235
 *                 scoringMode: "ELECTRONIC"
 *                 competitionLevel: "NACIONAL"
 *                 tournament: "Campeonato Nacional 2025"
 *                 category: "Senior -80kg"
 *                 configuredAt: "2025-01-01T12:00:00.000Z"
 *                 isActive: true
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *             example:
 *               success: false
 *               message: "ID de configuración requerido"
 *       500:
 *         description: Error interno del servidor
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/set-config', async (req, res) => {
  try {
    const { configurationId } = req.body

    if (!configurationId) {
      return res.status(400).json({
        success: false,
        message: 'ID de configuración requerido',
      })
    }

    // Desactivar todas las configuraciones
    await prisma.judgeConfiguration.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    })

    // Activar la configuración específica
    const updatedConfig = await prisma.judgeConfiguration.update({
      where: { id: parseInt(configurationId) },
      data: { isActive: true },
    })

    return res.json({
      success: true,
      message: 'Configuración activada exitosamente',
      data: updatedConfig,
    })
  } catch (error) {
    console.error('Error setting judge configuration:', error)
    return res.status(500).json({
      success: false,
      message: 'Error al establecer configuración',
      error: (error as Error).message,
    })
  }
})

export default router
