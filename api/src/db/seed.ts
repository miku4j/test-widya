import { db } from './connection.js'
import { users, productTypes, paymentTypes } from './schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

const defaultProductTypes = [
  { name: 'Oli', hargaSatuan: 20000 },
  { name: 'Tambal Ban', hargaSatuan: 10000 },
  { name: 'Asuransi', hargaSatuan: 15000 },
]

const defaultPaymentTypes = ['Gopay', 'E-money', 'Shopee', 'Cash']

export async function seed() {
  const existing = await db.select().from(users).where(eq(users.username, 'admin')).limit(1)
  if (existing.length === 0) {
    const hashed = await bcrypt.hash('admin', 10)
    await db.insert(users).values({ username: 'admin', password: hashed })
  }

  for (const pt of defaultProductTypes) {
    const exists = await db.select().from(productTypes).where(eq(productTypes.name, pt.name)).limit(1)
    if (exists.length === 0) {
      await db.insert(productTypes).values(pt)
    } else if (exists[0].hargaSatuan === 0) {
      await db.update(productTypes).set({ hargaSatuan: pt.hargaSatuan }).where(eq(productTypes.id, exists[0].id))
    }
  }

  for (const name of defaultPaymentTypes) {
    const exists = await db.select().from(paymentTypes).where(eq(paymentTypes.name, name)).limit(1)
    if (exists.length === 0) {
      await db.insert(paymentTypes).values({ name })
    }
  }
}
