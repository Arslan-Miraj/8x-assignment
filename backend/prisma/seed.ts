import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../dist/generated/prisma/client.js'

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
})

async function main() {
  const free = await prisma.plan.upsert({
    where: { name: 'Free' },
    update: { monthlyPrice: 0, productLimit: 10 },
    create: { name: 'Free', monthlyPrice: 0, productLimit: 10 },
  })
  const pro = await prisma.plan.upsert({
    where: { name: 'Pro' },
    update: { productLimit: null },
    create: { name: 'Pro', monthlyPrice: 3999, productLimit: null },
  })
  console.log(
    JSON.stringify([free, pro].map((plan) => ({
      id: plan.id,
      name: plan.name,
      monthlyPrice: plan.monthlyPrice.toString(),
      productLimit: plan.productLimit,
    }))),
  )

  const stores = await prisma.store.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      address: true,
      operatingHours: true,
      whatsappNumber: true,
      instagramUrl: true,
      facebookUrl: true,
      tiktokUrl: true,
    },
  })
  for (const store of stores) {
    const footerUnset = !store.address && !store.whatsappNumber && !store.instagramUrl
    if (footerUnset) {
      await prisma.store.update({
        where: { id: store.id },
        data: {
          description: store.description?.trim() || sampleFooter.description,
          address: sampleFooter.address,
          operatingHours: sampleFooter.operatingHours,
          whatsappNumber: sampleFooter.whatsappNumber,
          pickupAvailable: true,
          deliveryAvailable: true,
          instagramUrl: sampleFooter.instagramUrl,
          facebookUrl: sampleFooter.facebookUrl,
          tiktokUrl: sampleFooter.tiktokUrl,
        },
      })
    }
    for (const customer of sampleCustomers) {
      const key = phoneKey(customer.whatsappNumber)
      await prisma.customer.upsert({
        where: { storeId_phoneKey: { storeId: store.id, phoneKey: key } },
        update: {
          name: customer.name,
          whatsappNumber: customer.whatsappNumber,
          address: customer.address,
        },
        create: {
          storeId: store.id,
          name: customer.name,
          whatsappNumber: customer.whatsappNumber,
          phoneKey: key,
          address: customer.address,
        },
      })
    }
    for (const rider of sampleRiders) {
      await prisma.rider.upsert({
        where: { storeId_phone: { storeId: store.id, phone: rider.phone } },
        update: {
          name: rider.name,
          availability: rider.availability,
          accountStatus: rider.accountStatus,
        },
        create: {
          storeId: store.id,
          name: rider.name,
          phone: rider.phone,
          availability: rider.availability,
          accountStatus: rider.accountStatus,
        },
      })
    }
  }
  console.log(
    JSON.stringify({
      stores: stores.map((store) => store.name),
      customers: sampleCustomers.length,
      riders: sampleRiders.length,
    }),
  )
}

const sampleFooter = {
  description: 'Burgers, shakes, and fries.',
  address: 'Gulberg III, Lahore',
  operatingHours: 'Daily, 11:00 AM – 11:00 PM',
  whatsappNumber: '03005551234',
  instagramUrl: 'https://instagram.com/cheesybites',
  facebookUrl: 'https://facebook.com/cheesybites',
  tiktokUrl: 'https://tiktok.com/@cheesybites',
}

const sampleCustomers = [
  { name: 'Sana Ali', whatsappNumber: '03001234567', address: 'SA Gardens, Lahore' },
  { name: 'Hassan Raza', whatsappNumber: '03007654321', address: 'Gulberg III, Lahore' },
  { name: 'Ayesha Khan', whatsappNumber: '03215551234', address: 'DHA Phase 5, Lahore' },
  { name: 'Bilal Ahmed', whatsappNumber: '03331234567', address: 'Johar Town, Lahore' },
  { name: 'Maria Noor', whatsappNumber: '03119876543', address: 'Model Town, Lahore' },
]

const sampleRiders = [
  { name: 'Usman Tariq', phone: '03001112233', availability: 'available' as const, accountStatus: 'active' as const },
  { name: 'Hamza Iqbal', phone: '03004445566', availability: 'busy' as const, accountStatus: 'active' as const },
  { name: 'Farah Siddiqui', phone: '03007778899', availability: 'available' as const, accountStatus: 'active' as const },
  { name: 'Ali Hassan', phone: '03219887766', availability: 'inactive' as const, accountStatus: 'inactive' as const },
]

function phoneKey(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('0')) return `92${digits.slice(1)}`
  return digits
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
