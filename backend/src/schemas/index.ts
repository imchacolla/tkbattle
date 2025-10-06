import { z } from 'zod'

// =============================
// USER SCHEMAS
// =============================

export const UserRoleSchema = z.enum([
  'ADMIN',
  'ORGANIZER',
  'INSTRUCTOR',
  'COMPETITOR',
  'PARENT',
  'REFEREE',
  'OPERATOR',
])

export const CreateUserSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  firstName: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  lastName: z.string().min(2, 'El apellido debe tener al menos 2 caracteres'),
  phoneNumber: z.string().optional(),
  role: UserRoleSchema.default('COMPETITOR'),
})

export const LoginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
})

export const UpdateUserSchema = CreateUserSchema.partial().omit({
  password: true,
})

// =============================
// TOURNAMENT SCHEMAS
// =============================

export const TournamentStatusSchema = z.enum([
  'DRAFT',
  'OPEN_REGISTRATION',
  'REGISTRATION_CLOSED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
])

export const CreateTournamentSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  description: z.string().optional(),
  startDate: z.string().datetime('Fecha de inicio inválida'),
  endDate: z.string().datetime('Fecha de fin inválida').optional(),
  venue: z.string().min(3, 'El lugar debe tener al menos 3 caracteres'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  maxParticipants: z
    .number()
    .positive('Debe ser un número positivo')
    .optional(),
  registrationFee: z
    .number()
    .nonnegative('La tarifa no puede ser negativa')
    .optional(),
  registrationDeadline: z.string().datetime('Fecha límite inválida').optional(),
  rules: z.string().optional(),
  prizes: z.string().optional(),
  isPublic: z.boolean().default(true),
  livestreamUrl: z.string().url('URL inválida').optional(),
})

export const UpdateTournamentSchema = CreateTournamentSchema.partial()

// =============================
// CATEGORY SCHEMAS
// =============================

export const GenderSchema = z.enum(['MALE', 'FEMALE', 'MIXED'])
export const FightingStyleSchema = z.enum(['KYORUGI', 'POOMSAE', 'BREAKING'])

export const CreateCategorySchema = z
  .object({
    tournamentId: z.number().positive('ID de torneo inválido'),
    name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
    minAge: z.number().min(4, 'Edad mínima debe ser al menos 4 años'),
    maxAge: z.number().max(100, 'Edad máxima no puede ser mayor a 100 años'),
    minWeight: z.number().positive('Peso mínimo debe ser positivo'),
    maxWeight: z.number().positive('Peso máximo debe ser positivo'),
    gender: GenderSchema,
    style: FightingStyleSchema,
    belt: z.string().optional(),
    maxParticipants: z.number().positive().optional(),
    registrationFee: z.number().nonnegative().optional(),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.maxAge > data.minAge, {
    message: 'La edad máxima debe ser mayor que la edad mínima',
    path: ['maxAge'],
  })
  .refine((data) => data.maxWeight > data.minWeight, {
    message: 'El peso máximo debe ser mayor que el peso mínimo',
    path: ['maxWeight'],
  })

export const UpdateCategorySchema = z.object({
  name: z.string().min(3).optional(),
  minAge: z.number().min(4).optional(),
  maxAge: z.number().max(100).optional(),
  minWeight: z.number().positive().optional(),
  maxWeight: z.number().positive().optional(),
  gender: GenderSchema.optional(),
  style: FightingStyleSchema.optional(),
  belt: z.string().optional(),
  maxParticipants: z.number().positive().optional(),
  registrationFee: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
})

// =============================
// COMPETITOR SCHEMAS
// =============================

export const CreateCompetitorSchema = z.object({
  userId: z.number().positive('ID de usuario inválido'),
  clubId: z.number().positive('ID de club inválido'),
  categoryId: z.number().positive('ID de categoría inválido'),
  firstName: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  lastName: z.string().min(2, 'El apellido debe tener al menos 2 caracteres'),
  gender: GenderSchema,
  birthDate: z.string().date('Fecha de nacimiento inválida'),
  weight: z.number().positive('El peso debe ser positivo'),
  height: z.number().positive('La altura debe ser positiva').optional(),
  belt: z.string().min(1, 'El grado/cinturón es requerido'),
  yearsPractice: z
    .number()
    .nonnegative('Los años de práctica no pueden ser negativos')
    .optional(),
  bloodType: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: z.string().optional(),
  medicalNotes: z.string().optional(),
  photoUrl: z.string().url('URL de foto inválida').optional(),
  isActive: z.boolean().default(true),
})

export const UpdateCompetitorSchema = CreateCompetitorSchema.partial().omit({
  userId: true,
  clubId: true,
  categoryId: true,
})

// =============================
// CLUB SCHEMAS
// =============================

export const CreateClubSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  logo: z.string().url('URL de logo inválida').optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  phoneNumber: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  website: z.string().url('URL inválida').optional(),
  representative: z.string().optional(),
  foundedYear: z
    .number()
    .min(1900, 'Año de fundación inválido')
    .max(new Date().getFullYear())
    .optional(),
  isActive: z.boolean().default(true),
})

export const UpdateClubSchema = CreateClubSchema.partial()

// =============================
// MATCH SCHEMAS
// =============================

export const ScoringModeSchema = z.enum(['ELECTRONIC', 'MANUAL', 'HYBRID'])
export const MatchStatusSchema = z.enum([
  'SCHEDULED',
  'IN_PROGRESS',
  'PAUSED',
  'COMPLETED',
  'CANCELLED',
])

export const CreateMatchSchema = z
  .object({
    blueCompetitorId: z.number().positive('ID de competidor azul inválido'),
    redCompetitorId: z.number().positive('ID de competidor rojo inválido'),
    operatorUserId: z.number().positive('ID de operador inválido'),
    roundDuration: z.number().positive('Duración del round debe ser positiva'),
    numberOfRounds: z
      .number()
      .min(1, 'Debe haber al menos 1 round')
      .max(5, 'Máximo 5 rounds'),
    scoringMode: ScoringModeSchema,
    deviceMode: z.string(),
    minPower: z.number().nonnegative().optional(),
    notes: z.string().optional(),
  })
  .refine((data) => data.blueCompetitorId !== data.redCompetitorId, {
    message: 'Los competidores no pueden ser los mismos',
    path: ['redCompetitorId'],
  })

export const UpdateMatchSchema = z.object({
  operatorUserId: z.number().positive().optional(),
  roundDuration: z.number().positive().optional(),
  numberOfRounds: z.number().min(1).max(5).optional(),
  scoringMode: ScoringModeSchema.optional(),
  deviceMode: z.string().optional(),
  minPower: z.number().nonnegative().optional(),
  notes: z.string().optional(),
})

// =============================
// REGISTRATION SCHEMAS
// =============================

export const RegistrationStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
])
export const PaymentStatusSchema = z.enum([
  'PENDING',
  'PAID',
  'REFUNDED',
  'FAILED',
])

export const CreateRegistrationSchema = z.object({
  userId: z.number().positive('ID de usuario inválido'),
  tournamentId: z.number().positive('ID de torneo inválido'),
  categoryId: z.number().positive('ID de categoría inválido'),
  amount: z.number().nonnegative('El monto no puede ser negativo').optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
})

export const UpdateRegistrationSchema = z.object({
  status: RegistrationStatusSchema.optional(),
  paymentStatus: PaymentStatusSchema.optional(),
  amount: z.number().nonnegative().optional(),
  paymentMethod: z.string().optional(),
  paymentDate: z.string().datetime().optional(),
  notes: z.string().optional(),
})

// =============================
// NOTIFICATION SCHEMAS
// =============================

export const NotificationTypeSchema = z.enum([
  'REGISTRATION_CONFIRMATION',
  'PAYMENT_CONFIRMATION',
  'SCHEDULE_UPDATE',
  'MATCH_REMINDER',
  'RESULT_NOTIFICATION',
  'TOURNAMENT_UPDATE',
  'SYSTEM_ANNOUNCEMENT',
])

export const NotificationPrioritySchema = z.enum([
  'LOW',
  'NORMAL',
  'HIGH',
  'URGENT',
])

export const CreateNotificationSchema = z.object({
  userId: z.number().positive('ID de usuario inválido'),
  tournamentId: z.number().positive().optional(),
  type: NotificationTypeSchema,
  title: z.string().min(1, 'El título es requerido'),
  message: z.string().min(1, 'El mensaje es requerido'),
  priority: NotificationPrioritySchema.default('NORMAL'),
  scheduledFor: z.string().datetime().optional(),
})

// =============================
// HARDWARE SCHEMAS
// =============================

export const CreateHardwareConnectionSchema = z.object({
  matchId: z.number().positive('ID de combate inválido'),
  protocolId: z.number().positive('ID de protocolo inválido'),
  power: z.number().nonnegative('La potencia no puede ser negativa'),
  isHandshake: z.boolean().default(false),
  rawData: z.string().optional(),
})

export const CreateProtocolIdentifierSchema = z.object({
  dataIdentifier: z
    .number()
    .min(0)
    .max(255, 'Identificador debe estar entre 0-255'),
  judgeNumber: z.number().positive('Número de juez inválido'),
  actionType: z.string().min(1, 'Tipo de acción requerido'),
  competitorColor: z.enum(['blue', 'red', 'both']),
  deviceType: z.string().min(1, 'Tipo de dispositivo requerido'),
  isElectronic: z.boolean(),
  fixedPowerData: z.number().nonnegative(),
  pointsAwarded: z.number().nonnegative(),
  description: z.string().optional(),
})

// =============================
// COMMON SCHEMAS
// =============================

export const PaginationSchema = z.object({
  page: z.number().positive().default(1),
  limit: z.number().positive().max(100).default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

export const SearchSchema = z.object({
  query: z.string().min(1, 'Consulta de búsqueda requerida'),
  ...PaginationSchema.shape,
})

// =============================
// API RESPONSE SCHEMAS
// =============================

export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  message: z.string().optional(),
  error: z
    .object({
      message: z.string(),
      details: z.any().optional(),
    })
    .optional(),
  pagination: z
    .object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number(),
    })
    .optional(),
  timestamp: z.string().datetime(),
})

// Type exports for TypeScript
export type CreateUserInput = z.infer<typeof CreateUserSchema>
export type LoginInput = z.infer<typeof LoginSchema>
export type CreateTournamentInput = z.infer<typeof CreateTournamentSchema>
export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>
export type CreateCompetitorInput = z.infer<typeof CreateCompetitorSchema>
export type CreateClubInput = z.infer<typeof CreateClubSchema>
export type CreateMatchInput = z.infer<typeof CreateMatchSchema>
export type CreateRegistrationInput = z.infer<typeof CreateRegistrationSchema>
export type CreateNotificationInput = z.infer<typeof CreateNotificationSchema>
export type PaginationInput = z.infer<typeof PaginationSchema>
export type SearchInput = z.infer<typeof SearchSchema>
