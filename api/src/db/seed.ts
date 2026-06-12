import { db } from './connection.js'
import { users, productTypes, paymentTypes } from './schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

const defaultProductTypes = ['Oli', 'Tambal Ban', 'Asuransi']
const defaultPaymentTypes = ['Gopay', 'E-money', 'Shopee', 'Cash']

export async function seed() {
  const existing = await db.select().from(users).where(eq(users.username, 'admin')).limit(1)
  if (existing.length === 0) {
    const hashed = await bcrypt.hash('admin', 10)
    await db.insert(users).values({ username: 'admin', password: hashed })
  }

  for (const name of defaultProductTypes) {
    const exists = await db.select().from(productTypes).where(eq(productTypes.name, name)).limit(1)
    if (exists.length === 0) {
      await db.insert(productTypes).values({ name })
    }
  }

  for (const name of defaultPaymentTypes) {
    const exists = await db.select().from(paymentTypes).where(eq(paymentTypes.name, name)).limit(1)
    if (exists.length === 0) {
      await db.insert(paymentTypes).values({ name })
    }
  }
}
