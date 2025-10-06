import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Creando datos de prueba...')

  // Limpiar datos existentes
  await prisma.registration.deleteMany()
  await prisma.competitor.deleteMany()
  await prisma.category.deleteMany()
  await prisma.tournament.deleteMany()
  await prisma.club.deleteMany()
  await prisma.user.deleteMany()

  // Crear usuarios de prueba
  const hashedPassword = await bcrypt.hash('123456', 10)

  const adminUser = await prisma.user.create({
    data: {
      firstName: 'Admin',
      lastName: 'Sistema',
      email: 'admin@taekwondo.com',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
      emailVerified: true,
    },
  })

  const organizerUser = await prisma.user.create({
    data: {
      firstName: 'Carlos',
      lastName: 'Organizador',
      email: 'organizador@taekwondo.com',
      password: hashedPassword,
      role: 'ORGANIZER',
      isActive: true,
      emailVerified: true,
    },
  })

  // Crear usuarios competidores
  const competitor1User = await prisma.user.create({
    data: {
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan.perez@email.com',
      password: hashedPassword,
      role: 'COMPETITOR',
      isActive: true,
      emailVerified: true,
    },
  })

  // Crear clubs
  const club1 = await prisma.club.create({
    data: {
      name: 'Dojang Kim',
      address: 'Av. Principal 123',
      city: 'Lima',
      country: 'Perú',
      email: 'contacto@dojangkim.com',
      website: 'https://dojangkim.com',
    },
  })

  // Crear torneo
  const tournament = await prisma.tournament.create({
    data: {
      name: 'Campeonato Nacional de Taekwondo 2025',
      description: 'Campeonato nacional con categorías juveniles y adultos',
      startDate: new Date('2025-11-15'),
      endDate: new Date('2025-11-17'),
      venue: 'Polideportivo Nacional',
      address: 'Av. Deporte 123',
      city: 'Lima',
      country: 'Perú',
      organizerId: organizerUser.id,
      status: 'OPEN_REGISTRATION',
      maxParticipants: 500,
      registrationDeadline: new Date('2025-11-01'),
    },
  })

  // Crear categoría
  const category = await prisma.category.create({
    data: {
      name: 'Juvenil Masculino -55kg',
      minAge: 14,
      maxAge: 17,
      minWeight: 45,
      maxWeight: 55,
      gender: 'MALE',
      style: 'KYORUGI',
      belt: 'Cinturón Negro',
      maxParticipants: 32,
      registrationFee: 50.0,
      tournamentId: tournament.id,
    },
  })

  // Crear competidor
  const competitor = await prisma.competitor.create({
    data: {
      userId: competitor1User.id,
      clubId: club1.id,
      categoryId: category.id,
      firstName: 'Juan',
      lastName: 'Pérez',
      birthDate: new Date('2007-05-15'),
      gender: 'MALE',
      weight: 52.5,
      height: 165,
      belt: 'Dan 1',
      isActive: true,
    },
  })

  // Crear registración
  await prisma.registration.create({
    data: {
      userId: competitor1User.id,
      tournamentId: tournament.id,
      categoryId: category.id,
      status: 'APPROVED',
      paymentStatus: 'PAID',
      notes: 'Registro de prueba',
    },
  })

  console.log('✅ Datos de prueba creados exitosamente:')
  console.log(`👤 Usuarios: ${await prisma.user.count()}`)
  console.log(`🏛️  Clubs: ${await prisma.club.count()}`)
  console.log(`🏆 Torneos: ${await prisma.tournament.count()}`)
  console.log(`📋 Categorías: ${await prisma.category.count()}`)
  console.log(`🥋 Competidores: ${await prisma.competitor.count()}`)
  console.log(`📝 Registraciones: ${await prisma.registration.count()}`)

  console.log('\n🔐 Credenciales de prueba:')
  console.log('Admin: admin@taekwondo.com / 123456')
  console.log('Organizador: organizador@taekwondo.com / 123456')
  console.log('Competidor: juan.perez@email.com / 123456')
}

main()
  .catch((e) => {
    console.error('❌ Error creando datos de prueba:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
