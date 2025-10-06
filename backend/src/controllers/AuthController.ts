import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'
import { AppError } from '../middleware/errorHandler'
import { CreateUserInput, LoginInput } from '../schemas'

const prisma = new PrismaClient()

export class AuthController {
  async register(userData: CreateUserInput) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email },
    })

    if (existingUser) {
      throw new AppError('El email ya está en uso', 409)
    }

    // Hash password
    const saltRounds = 12
    const hashedPassword = await bcrypt.hash(userData.password, saltRounds)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: userData.email,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        phoneNumber: userData.phoneNumber,
        role: userData.role,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    // Generate JWT token
    const token = this.generateToken(user.id, user.role)

    // Send verification email (implementation would go here)
    // await this.sendVerificationEmail(user.email, user.firstName);

    return {
      user,
      token,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  }

  async login(loginData: LoginInput) {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: loginData.email },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) {
      throw new AppError('Credenciales inválidas', 401)
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError('Cuenta desactivada. Contacte al administrador', 401)
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      loginData.password,
      user.password,
    )

    if (!isPasswordValid) {
      throw new AppError('Credenciales inválidas', 401)
    }

    // Generate JWT token
    const token = this.generateToken(user.id, user.role)

    // Remove password from response
    const { password, ...userWithoutPassword } = user

    return {
      user: userWithoutPassword,
      token,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  }

  async getProfile(userId: number) {
    if (!userId) {
      throw new AppError('Usuario no autenticado', 401)
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        // Include related data
        managedTournaments: {
          select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
          },
        },
        competitors: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            club: {
              select: {
                id: true,
                name: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
                tournament: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!user) {
      throw new AppError('Usuario no encontrado', 404)
    }

    return user
  }

  async logout(userId?: number) {
    // In a more sophisticated implementation, you might want to:
    // 1. Add the token to a blacklist
    // 2. Update last logout time
    // 3. Clear any active sessions

    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          updatedAt: new Date(),
        },
      })
    }

    return { message: 'Sesión cerrada exitosamente' }
  }

  async verifyEmail(token: string) {
    try {
      // Verify and decode the token
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId: number
      }

      // Update user's email verification status
      const user = await prisma.user.update({
        where: { id: decoded.userId },
        data: { emailVerified: true },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          emailVerified: true,
        },
      })

      return user
    } catch (error) {
      throw new AppError('Token de verificación inválido o expirado', 400)
    }
  }

  async requestPasswordReset(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      // Don't reveal if email exists or not for security
      return {
        message: 'Si el email existe, recibirás un enlace de recuperación',
      }
    }

    // Generate reset token
    const resetToken = this.generateResetToken(user.id)

    // In a real implementation, you would:
    // 1. Store the reset token with expiration in database
    // 2. Send reset email with the token
    // await this.sendPasswordResetEmail(user.email, resetToken);

    return {
      message: 'Si el email existe, recibirás un enlace de recuperación',
    }
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      // Verify reset token
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId: number
        type: string
      }

      if (decoded.type !== 'reset') {
        throw new AppError('Token inválido', 400)
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12)

      // Update user password
      await prisma.user.update({
        where: { id: decoded.userId },
        data: { password: hashedPassword },
      })

      return { message: 'Contraseña actualizada exitosamente' }
    } catch (error) {
      throw new AppError('Token de recuperación inválido o expirado', 400)
    }
  }

  private generateToken(userId: number, role: string): string {
    const payload = {
      userId,
      role,
      type: 'access',
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      throw new Error('JWT_SECRET not configured')
    }

    return jwt.sign(payload, secret, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    } as jwt.SignOptions)
  }

  private generateResetToken(userId: number): string {
    const payload = {
      userId,
      type: 'reset',
    }

    return jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: '1h', // Reset tokens expire in 1 hour
    })
  }

  // TODO: Implement email verification system
  /*
  private generateEmailVerificationToken(userId: number): string {
    const payload = {
      userId,
      type: 'email_verification'
    };

    return jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: '24h' // Email verification tokens expire in 24 hours
    });
  }

  // Helper method to send verification email (placeholder)
  private async sendVerificationEmail(email: string, firstName: string) {
    // Implementation would use nodemailer or similar service
    console.log(`📧 Sending verification email to ${email} for ${firstName}`);
    // const verificationToken = this.generateEmailVerificationToken(userId);
    // await emailService.sendVerificationEmail(email, firstName, verificationToken);
  }

  // Helper method to send password reset email (placeholder)
  private async sendPasswordResetEmail(email: string, resetToken: string) {
    // Implementation would use nodemailer or similar service
    console.log(`📧 Sending password reset email to ${email}`);
    // await emailService.sendPasswordResetEmail(email, resetToken);
  }
  */
}
