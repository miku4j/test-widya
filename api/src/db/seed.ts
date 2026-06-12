import { db } from './connection.js'
import { users, productTypes, paymentTypes, transactions } from './schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'

const defaultProductTypes = [
  { name: 'Oli', hargaSatuan: 20000 },
  { name: 'Tambal Ban', hargaSatuan: 10000 },
  { name: 'Asuransi', hargaSatuan: 15000 },
]

const defaultPaymentTypes = ['Gopay', 'E-money', 'Shopee', 'Cash']

export async function seed() {
  const existing = await db.select().from(users).where(eq(users.email, 'admin@admin.com')).limit(1)
  if (existing.length === 0) {
    const hashed = await bcrypt.hash('admin', 10)
    await db.insert(users).values({ email: 'admin@admin.com', password: hashed })
  }

  for (const pt of defaultProductTypes) {
    const exists = await db
      .select()
      .from(productTypes)
      .where(eq(productTypes.name, pt.name))
      .limit(1)
    if (exists.length === 0) {
      await db.insert(productTypes).values(pt)
    } else if (exists[0].hargaSatuan === 0) {
      await db
        .update(productTypes)
        .set({ hargaSatuan: pt.hargaSatuan })
        .where(eq(productTypes.id, exists[0].id))
    }
  }

  for (const name of defaultPaymentTypes) {
    const exists = await db.select().from(paymentTypes).where(eq(paymentTypes.name, name)).limit(1)
    if (exists.length === 0) {
      await db.insert(paymentTypes).values({ name })
    }
  }

  const anyTx = await db.select({ id: transactions.id }).from(transactions).limit(1)
  if (anyTx.length > 0) return

  const products = await db.select().from(productTypes).orderBy(productTypes.id)
  const payments = await db.select().from(paymentTypes).orderBy(paymentTypes.id)
  const now = new Date()

  const txData = Array.from({ length: 30 }, () => {
    const product = products[Math.floor(Math.random() * products.length)]
    const payment = payments[Math.floor(Math.random() * payments.length)]
    const quantity = Math.floor(Math.random() * 10) + 1
    const totalHarga = quantity * product.hargaSatuan
    const date = new Date(+now - Math.floor(Math.random() * 30 * 86400000))
    date.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60), 0, 0)

    return {
      kode: `T-${crypto.randomUUID().slice(0, 8)}`,
      tanggal: date,
      jenisProdukId: product.id,
      quantity,
      hargaSatuan: product.hargaSatuan,
      totalHarga,
      tipePembayaranId: payment.id,
    }
  })

  await db.insert(transactions).values(txData)
}
