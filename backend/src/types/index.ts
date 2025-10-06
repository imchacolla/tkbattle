// Global type extensions for Express
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number
        role: string
        email: string
      }
    }
  }
}

// Serial Port Types
export interface SerialPortConfig {
  path: string
  baudRate: number
  dataBits: 8
  parity: 'none'
  stopBits: 1
  autoOpen: boolean
  highWaterMark: number
}

export interface ControllerMapping {
  control: string
  button: string
}

export interface ControllerData {
  controlId: string
  button: string
  timestamp: Date
  rawValue: number
  hexValue: string
  power?: number
}

// Control Events Types
export interface ControlEvent {
  controlId: string
  button: string
  buttonName: string
  timestamp: Date
  rawValue: number
  hexValue: string
  power?: number
}

// WebSocket Types
export interface ConnectedUser {
  id: string
  userId?: number
  role?: string
  tournamentId?: number
  matchId?: number
}

export interface MatchScoringData {
  judgeId: string
  action: string
  competitor: string
  points: number
  timestamp: string
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: {
    message: string
    details?: any
  }
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  timestamp: string
}

// Error Types
export interface CustomError extends Error {
  statusCode?: number
  isOperational?: boolean
}

// JWT Payload Types
export interface JWTPayload {
  userId: number
  role: string
  type: 'access' | 'refresh' | 'reset' | 'email_verification'
  iat?: number
  exp?: number
}

// Database Entity Types (simplified)
export interface User {
  id: number
  email: string
  firstName: string
  lastName: string
  phoneNumber?: string
  role: UserRole
  isActive: boolean
  emailVerified: boolean
  createdAt: Date
  updatedAt: Date
}

export enum UserRole {
  ADMIN = 'ADMIN',
  ORGANIZER = 'ORGANIZER',
  INSTRUCTOR = 'INSTRUCTOR',
  COMPETITOR = 'COMPETITOR',
  PARENT = 'PARENT',
  REFEREE = 'REFEREE',
  OPERATOR = 'OPERATOR',
}

export interface Tournament {
  id: number
  name: string
  description?: string
  startDate: Date
  endDate?: Date
  venue: string
  address?: string
  city?: string
  country?: string
  organizerId: number
  status: TournamentStatus
  logo?: string
  maxParticipants?: number
  registrationFee?: number
  registrationDeadline?: Date
  rules?: string
  prizes?: string
  isPublic: boolean
  livestreamUrl?: string
  createdAt: Date
  updatedAt: Date
}

export enum TournamentStatus {
  DRAFT = 'DRAFT',
  OPEN_REGISTRATION = 'OPEN_REGISTRATION',
  REGISTRATION_CLOSED = 'REGISTRATION_CLOSED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export interface Category {
  id: number
  tournamentId: number
  name: string
  minAge: number
  maxAge: number
  minWeight: number
  maxWeight: number
  gender: Gender
  style: FightingStyle
  belt?: string
  maxParticipants?: number
  registrationFee?: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  MIXED = 'MIXED',
}

export enum FightingStyle {
  KYORUGI = 'KYORUGI',
  POOMSAE = 'POOMSAE',
  BREAKING = 'BREAKING',
}

export interface Competitor {
  id: number
  userId: number
  clubId: number
  categoryId: number
  firstName: string
  lastName: string
  gender: Gender
  birthDate: Date
  weight: number
  height?: number
  belt: string
  yearsPractice?: number
  bloodType?: string
  emergencyContact?: string
  emergencyPhone?: string
  medicalNotes?: string
  photoUrl?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Match {
  id: number
  blueCompetitorId: number
  redCompetitorId: number
  operatorUserId: number
  roundDuration: number
  numberOfRounds: number
  scoringMode: ScoringMode
  deviceMode: string
  minPower?: number
  communicationEstablished: boolean
  startTime?: Date
  endTime?: Date
  status: MatchStatus
  currentRound: number
  timeRemaining: number
  lastHandshake?: Date
  winnerColor?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export enum ScoringMode {
  ELECTRONIC = 'ELECTRONIC',
  MANUAL = 'MANUAL',
  HYBRID = 'HYBRID',
}

export enum MatchStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

// Hardware Communication Types
export interface HardwareConnection {
  id: number
  matchId: number
  protocolId: number
  power: number
  timestamp: Date
  processed: boolean
  isHandshake: boolean
  rawData?: string
}

export interface ProtocolIdentifier {
  id: number
  dataIdentifier: number
  judgeNumber: number
  actionType: string
  competitorColor: string
  deviceType: string
  isElectronic: boolean
  fixedPowerData: number
  pointsAwarded: number
  description?: string
  createdAt: Date
  updatedAt: Date
}

// Notification Types
export interface Notification {
  id: number
  userId: number
  tournamentId?: number
  type: NotificationType
  title: string
  message: string
  isRead: boolean
  priority: NotificationPriority
  scheduledFor?: Date
  sentAt?: Date
  createdAt: Date
  updatedAt: Date
}

export enum NotificationType {
  REGISTRATION_CONFIRMATION = 'REGISTRATION_CONFIRMATION',
  PAYMENT_CONFIRMATION = 'PAYMENT_CONFIRMATION',
  SCHEDULE_UPDATE = 'SCHEDULE_UPDATE',
  MATCH_REMINDER = 'MATCH_REMINDER',
  RESULT_NOTIFICATION = 'RESULT_NOTIFICATION',
  TOURNAMENT_UPDATE = 'TOURNAMENT_UPDATE',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
}

export enum NotificationPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

// Utility Types
export type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type SortOrder = 'asc' | 'desc'

export type SearchParams = {
  query?: string
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: SortOrder
}

// Export for module declaration
export {}
