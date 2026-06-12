import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { transactions, productTypes } from '../db/schema.js'
import { eq, and, gte, lte, desc } from 'drizzle-orm'
import crypto from 'node:crypto'

interface TransactionBody {
  tanggal: string
  jenisProdukId: number
  quantity: number
  tipePembayaranId: number
}

async function getHargaSatuan(jenisProdukId: number) {
  const [product] = await db
    .select()
    .from(productTypes)
    .where(eq(productTypes.id, jenisProdukId))
    .limit(1)
  return product?.hargaSatuan ?? null
}

async function withJoins(id: number) {
  const result = await db.query.transactions.findFirst({
    where: eq(transactions.id, id),
    with: { jenisProduk: true, tipePembayaran: true },
  })
  if (!result) return null
  return {
    ...result,
    jenisProduk: result.jenisProduk.name,
    tipePembayaran: result.tipePembayaran.name,
  }
}

export async function transactionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', app.authenticate)

  app.get('/', async (request) => {
    const { startDate, endDate } = request.query as { startDate?: string; endDate?: string }

    const conditions = []
    if (startDate) conditions.push(gte(transactions.tanggal, new Date(startDate)))
    if (endDate) conditions.push(lte(transactions.tanggal, new Date(endDate)))

    const data = await db.query.transactions.findMany({
      with: {
        jenisProduk: true,
        tipePembayaran: true,
      },
      where: and(...conditions),
      orderBy: desc(transactions.tanggal),
    })

    return {
      data: data.map((t) => ({
        ...t,
        jenisProduk: t.jenisProduk.name,
        tipePembayaran: t.tipePembayaran.name,
      })),
      total: data.length,
    }
  })

  app.post('/', async (request, reply) => {
    const body = request.body as TransactionBody
    const quantity = Number(body.quantity)
    const hargaSatuan = await getHargaSatuan(body.jenisProdukId)
    if (hargaSatuan === null) {
      return reply.status(400).send({ error: 'Invalid product type' })
    }
    const totalHarga = quantity * hargaSatuan
    const kode = `T-${crypto.randomUUID().slice(0, 8)}`

    const [created] = await db
      .insert(transactions)
      .values({
        kode,
        tanggal: new Date(body.tanggal),
        jenisProdukId: body.jenisProdukId,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaranId: body.tipePembayaranId,
      })
      .returning()

    const result = await withJoins(created.id)
    return reply.status(201).send(result)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = request.body as TransactionBody
    const quantity = Number(body.quantity)
    const hargaSatuan = await getHargaSatuan(body.jenisProdukId)
    if (hargaSatuan === null) {
      return reply.status(400).send({ error: 'Invalid product type' })
    }
    const totalHarga = quantity * hargaSatuan

    await db
      .update(transactions)
      .set({
        tanggal: new Date(body.tanggal),
        jenisProdukId: body.jenisProdukId,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaranId: body.tipePembayaranId,
        updatedAt: new Date(),
      })
      .where(eq(transactions.id, Number(id)))

    const result = await withJoins(Number(id))
    if (!result) {
      return reply.status(404).send({ error: 'Transaction not found' })
    }
    return result
  })

  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const [deleted] = await db
      .delete(transactions)
      .where(eq(transactions.id, Number(id)))
      .returning()

    if (!deleted) {
      return reply.status(404).send({ error: 'Transaction not found' })
    }
    return reply.status(204).send()
  })
}
