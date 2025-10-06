import { Router, Request, Response } from 'express'
import { asyncHandler } from '../middleware/errorHandler'
import { CreateUserSchema, LoginSchema } from '../schemas'
import { AuthController } from '../controllers/AuthController'

const router = Router()
const authController = new AuthController()

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: Autenticación y gestión de usuarios
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - email
 *         - password
 *         - firstName
 *         - lastName
 *       properties:
 *         id:
 *           type: integer
 *           description: ID único del usuario
 *         email:
 *           type: string
 *           format: email
 *           description: Email del usuario
 *         firstName:
 *           type: string
 *           description: Nombre del usuario
 *         lastName:
 *           type: string
 *           description: Apellido del usuario
 *         phoneNumber:
 *           type: string
 *           description: Número de teléfono
 *         role:
 *           type: string
 *           enum: [ADMIN, ORGANIZER, INSTRUCTOR, COMPETITOR, PARENT, REFEREE, OPERATOR]
 *           description: Rol del usuario
 *         isActive:
 *           type: boolean
 *           description: Si el usuario está activo
 *         emailVerified:
 *           type: boolean
 *           description: Si el email está verificado
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de creación
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Fecha de última actualización
 *
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Email del usuario
 *         password:
 *           type: string
 *           description: Contraseña del usuario
 *
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *         - firstName
 *         - lastName
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Email del usuario
 *         password:
 *           type: string
 *           minimum: 8
 *           description: Contraseña del usuario
 *         firstName:
 *           type: string
 *           description: Nombre del usuario
 *         lastName:
 *           type: string
 *           description: Apellido del usuario
 *         phoneNumber:
 *           type: string
 *           description: Número de teléfono
 *         role:
 *           type: string
 *           enum: [ADMIN, ORGANIZER, INSTRUCTOR, COMPETITOR, PARENT, REFEREE, OPERATOR]
 *           default: COMPETITOR
 *           description: Rol del usuario
 *
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: object
 *           properties:
 *             user:
 *               $ref: '#/components/schemas/User'
 *             token:
 *               type: string
 *               description: JWT token
 *             expiresIn:
 *               type: string
 *               description: Tiempo de expiración del token
 *         message:
 *           type: string
 *         timestamp:
 *           type: string
 *           format: date-time
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               description: Mensaje de error
 *             details:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   field:
 *                     type: string
 *                   message:
 *                     type: string
 *                   code:
 *                     type: string
 *         timestamp:
 *           type: string
 *           format: date-time
 *         path:
 *           type: string
 *
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: Autenticación y gestión de usuarios
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registrar nuevo usuario
 *     description: Crea una nueva cuenta de usuario en el sistema
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *           example:
 *             email: "usuario@example.com"
 *             password: "password123"
 *             firstName: "Juan"
 *             lastName: "Pérez"
 *             phoneNumber: "+57300123456"
 *             role: "COMPETITOR"
 *     responses:
 *       201:
 *         description: Usuario creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *             example:
 *               success: true
 *               data:
 *                 user:
 *                   id: 1
 *                   email: "usuario@example.com"
 *                   firstName: "Juan"
 *                   lastName: "Pérez"
 *                   role: "COMPETITOR"
 *                   isActive: true
 *                   emailVerified: false
 *                 token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 expiresIn: "7d"
 *               message: "Usuario registrado exitosamente"
 *               timestamp: "2023-10-01T12:00:00.000Z"
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: El email ya está en uso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  '/register',
  asyncHandler(async (req: Request, res: Response) => {
    const validatedData = CreateUserSchema.parse(req.body)
    const result = await authController.register(validatedData)

    res.status(201).json({
      success: true,
      data: result,
      message: 'Usuario registrado exitosamente',
      timestamp: new Date().toISOString(),
    })
  }),
)

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión
 *     description: Autentica un usuario y devuelve un token JWT
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           example:
 *             email: "usuario@example.com"
 *             password: "password123"
 *     responses:
 *       200:
 *         description: Login exitoso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *             example:
 *               success: true
 *               data:
 *                 user:
 *                   id: 1
 *                   email: "usuario@example.com"
 *                   firstName: "Juan"
 *                   lastName: "Pérez"
 *                   role: "COMPETITOR"
 *                   isActive: true
 *                 token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 expiresIn: "7d"
 *               message: "Login exitoso"
 *               timestamp: "2023-10-01T12:00:00.000Z"
 *       400:
 *         description: Error de validación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Credenciales inválidas
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const validatedData = LoginSchema.parse(req.body)
    const result = await authController.login(validatedData)

    res.status(200).json({
      success: true,
      data: result,
      message: 'Login exitoso',
      timestamp: new Date().toISOString(),
    })
  }),
)

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Obtener perfil del usuario autenticado
 *     description: Devuelve la información del usuario actualmente autenticado
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: No autorizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(
  '/me',
  asyncHandler(async (req: Request, res: Response) => {
    // This would use authentication middleware to get the user
    if (!req.user?.id) {
      throw new Error('User not authenticated')
    }
    const user = await authController.getProfile(req.user.id)

    res.status(200).json({
      success: true,
      data: user,
      timestamp: new Date().toISOString(),
    })
  }),
)

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Cerrar sesión
 *     description: Invalida el token JWT del usuario
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sesión cerrada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Sesión cerrada exitosamente"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: No autorizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  '/logout',
  asyncHandler(async (req: Request, res: Response) => {
    await authController.logout(req.user?.id)

    res.status(200).json({
      success: true,
      message: 'Sesión cerrada exitosamente',
      timestamp: new Date().toISOString(),
    })
  }),
)

/**
 * @swagger
 * /api/auth/verify-email:
 *   post:
 *     summary: Verificar email
 *     description: Verifica el email del usuario con un token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token de verificación de email
 *           example:
 *             token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *     responses:
 *       200:
 *         description: Email verificado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Email verificado exitosamente"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Token inválido o expirado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  '/verify-email',
  asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body
    await authController.verifyEmail(token)

    res.status(200).json({
      success: true,
      message: 'Email verificado exitosamente',
      timestamp: new Date().toISOString(),
    })
  }),
)

export default router
