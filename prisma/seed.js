import { PrismaClient } from '../generated/prisma/index.js'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Create demo user
  const passwordHash = await bcrypt.hash('demo123', 10)

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@rehab.pt' },
    update: {},
    create: {
      email: 'demo@rehab.pt',
      passwordHash,
      profile: {
        name: 'Demo User',
        bio: 'Utilizador de demonstração'
      },
      subscription: {
        planId: 'pro',
        billing: 'monthly',
        amount: 29.99,
        currency: 'EUR',
        startedAt: Date.now(),
        status: 'active'
      },
      verification: {
        verifiedAt: Date.now()
      }
    }
  })

  console.log('✅ Demo user created:', demoUser.email)

  // Create contractors
  const contractor1 = await prisma.contractor.create({
    data: {
      userId: demoUser.id,
      name: 'Construções Silva, Lda',
      nif: '123456789',
      email: 'construcoes.silva@example.com',
      phone: '+351 912 345 678',
      specialties: ['Construção Civil', 'Remodelações'],
      license: 'ALV-2024-001',
      insurance: 'SEG-2024-001',
      rating: 4.5,
      status: 'active',
      documents: []
    }
  })

  const contractor2 = await prisma.contractor.create({
    data: {
      userId: demoUser.id,
      name: 'Pinturas Costa',
      nif: '987654321',
      email: 'pinturas.costa@example.com',
      phone: '+351 913 456 789',
      specialties: ['Pintura', 'Acabamentos'],
      license: 'ALV-2024-002',
      insurance: 'SEG-2024-002',
      rating: 4.8,
      status: 'active',
      documents: []
    }
  })

  console.log('✅ Contractors created')

  // Create project
  const project = await prisma.project.create({
    data: {
      userId: demoUser.id,
      name: 'Remodelação Apartamento T2',
      description: 'Remodelação completa de apartamento T2 em Lisboa',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-04-15'),
      totalBudget: 50000,
      progress: 45,
      risk: 'low',
      status: 'in_progress'
    }
  })

  console.log('✅ Project created')

  // Create budget with items
  const budget = await prisma.budget.create({
    data: {
      userId: demoUser.id,
      projectId: project.id,
      contractorId: contractor1.id,
      status: 'approved',
      approvedAt: new Date(),
      items: {
        create: [
          {
            description: 'Demolições',
            quantity: 1,
            unit: 'verba',
            unitPrice: 5000,
            iva: 23
          },
          {
            description: 'Alvenarias',
            quantity: 25,
            unit: 'm²',
            unitPrice: 150,
            iva: 23
          },
          {
            description: 'Pintura',
            quantity: 80,
            unit: 'm²',
            unitPrice: 25,
            iva: 23
          }
        ]
      }
    }
  })

  console.log('✅ Budget created with items')

  // Create tasks
  await prisma.task.createMany({
    data: [
      {
        userId: demoUser.id,
        projectId: project.id,
        title: 'Demolições',
        description: 'Demolição de paredes não estruturais',
        responsibleId: contractor1.id,
        startDate: new Date('2024-01-15'),
        endDate: new Date('2024-01-25'),
        estimatedCost: 5000,
        progress: 100,
        status: 'completed'
      },
      {
        userId: demoUser.id,
        projectId: project.id,
        title: 'Pintura geral',
        description: 'Pintura de todas as divisões',
        responsibleId: contractor2.id,
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-03-20'),
        estimatedCost: 2500,
        progress: 60,
        status: 'in_progress'
      }
    ]
  })

  console.log('✅ Tasks created')

  // Create payment
  await prisma.payment.create({
    data: {
      userId: demoUser.id,
      projectId: project.id,
      contractorId: contractor1.id,
      budgetId: budget.id,
      milestone: 'Pagamento inicial',
      percentage: 30,
      amount: 15000,
      date: new Date('2024-01-15'),
      notes: 'Pagamento de sinal conforme contrato'
    }
  })

  console.log('✅ Payment created')
  console.log('🎉 Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
