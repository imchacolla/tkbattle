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

  const instructorUser = await prisma.user.create({
    data: {
      firstName: 'María',
      lastName: 'Instructora',
      email: 'instructora@taekwondo.com',
      password: hashedPassword,
      role: 'INSTRUCTOR',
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
      headInstructorId: instructorUser.id,
    },
  })

  const club2 = await prisma.club.create({
    data: {
      name: 'Academia Lee',
      address: 'Jr. Deportes 456',
      city: 'Lima',
      country: 'Perú',
      email: 'info@academialee.com',
      headInstructorId: instructorUser.id,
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

  // Crear categorías
  const categories = await Promise.all([
    prisma.category.create({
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
    }),
    prisma.category.create({
      data: {
        name: 'Juvenil Femenino -49kg',
        minAge: 14,
        maxAge: 17,
        minWeight: 40,
        maxWeight: 49,
        gender: 'FEMALE',
        style: 'KYORUGI',
        belt: 'Cinturón Negro',
        maxParticipants: 32,
        registrationFee: 50.0,
        tournamentId: tournament.id,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Poomsae Adulto Mixto',
        minAge: 18,
        maxAge: 35,
        minWeight: 0,
        maxWeight: 150,
        gender: 'MIXED',
        style: 'POOMSAE',
        belt: 'Cinturón Negro',
        maxParticipants: 20,
        registrationFee: 40.0,
        tournamentId: tournament.id,
      },
    }),
  ])

  // Crear competidores
  const competitors = await Promise.all([
    prisma.competitor.create({
      data: {
        firstName: 'Juan',
        lastName: 'Pérez',
        birthDate: new Date('2007-05-15'),
        gender: 'MALE',
        weight: 52.5,
        height: 165,
        belt: 'Dan 1',
        clubId: club1.id,
        isActive: true,
      },
    }),
    prisma.competitor.create({
      data: {
        firstName: 'Ana',
        lastName: 'García',
        birthDate: new Date('2006-08-22'),
        gender: 'FEMALE',
        weight: 47.0,
        height: 158,
        belt: 'Dan 1',
        clubId: club2.id,
        isActive: true,
      },
    }),
    prisma.competitor.create({
      data: {
        firstName: 'Luis',
        lastName: 'Rodríguez',
        birthDate: new Date('1995-03-10'),
        gender: 'MALE',
        weight: 70.0,
        height: 175,
        belt: 'Dan 3',
        clubId: club1.id,
        isActive: true,
      },
    }),
  ])

  // Crear registraciones
  await Promise.all(
    competitors.map((competitor, index) =>
      prisma.registration.create({
        data: {
          userId: competitor.id,
          categoryId: categories[index].id,
          status: 'APPROVED',
          paymentStatus: 'PAID',
          registrationFee: categories[index].registrationFee,
          notes: 'Registro de prueba',
        },
      }),
    ),
  )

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
  console.log('Instructor: instructora@taekwondo.com / 123456')
}

main()
  .catch((e) => {
    console.error('❌ Error creando datos de prueba:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
