import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { transactions, productTypes } from '../db/schema.js'
import { eq, and, gte, lte, desc, asc, sql } from 'drizzle-orm'
import crypto from 'node:crypto'
import { TransactionSchema } from '@app/shared/schemas/transaction.js'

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
    const { startDate, endDate, page, limit, sortField, sortOrder } = request.query as {
      startDate?: string
      endDate?: string
      page?: string
      limit?: string
      sortField?: string
      sortOrder?: string
    }

    const currentPage = Math.max(1, Number(page) || 1)
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 10))
    const offset = (currentPage - 1) * pageSize

    const conditions = []
    if (startDate) conditions.push(gte(transactions.tanggal, new Date(startDate)))
    if (endDate) conditions.push(lte(transactions.tanggal, new Date(endDate)))
    const where = and(...conditions)

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(where)

    const sortFieldMap: Record<string, any> = {
      kode: transactions.kode,
      tanggal: transactions.tanggal,
      quantity: transactions.quantity,
      hargaSatuan: transactions.hargaSatuan,
      totalHarga: transactions.totalHarga,
    }

    const column = sortFieldMap[sortField ?? ''] ?? transactions.tanggal
    const orderBy = sortOrder === 'asc' ? asc(column) : desc(column)

    const data = await db.query.transactions.findMany({
      with: {
        jenisProduk: true,
        tipePembayaran: true,
      },
      where,
      orderBy,
      offset,
      limit: pageSize,
    })

    return {
      data: data.map((t) => ({
        ...t,
        jenisProduk: t.jenisProduk.name,
        tipePembayaran: t.tipePembayaran.name,
      })),
      total: Number(countResult.count),
    }
  })

  app.post('/', async (request, reply) => {
    const result = TransactionSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({
        errors: result.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      })
    }

    const body = result.data
    const quantity = Number(body.quantity)
    const hargaSatuan = await getHargaSatuan(body.jenisProdukId)
    if (hargaSatuan === null) {
      return reply
        .status(400)
        .send({ errors: [{ field: 'jenisProdukId', message: 'Invalid product type' }] })
    }
    const totalHarga = quantity * hargaSatuan
    const kode = `T-${crypto.randomUUID().slice(0, 8)}`

    const [created] = await db
      .insert(transactions)
      .values({
        kode,
        tanggal: body.tanggal,
        jenisProdukId: body.jenisProdukId,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaranId: body.tipePembayaranId,
      })
      .returning()

    const tx = await withJoins(created.id)
    return reply.status(201).send(tx)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    const result = TransactionSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({
        errors: result.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      })
    }

    const body = result.data
    const quantity = Number(body.quantity)
    const hargaSatuan = await getHargaSatuan(body.jenisProdukId)
    if (hargaSatuan === null) {
      return reply
        .status(400)
        .send({ errors: [{ field: 'jenisProdukId', message: 'Invalid product type' }] })
    }
    const totalHarga = quantity * hargaSatuan

    await db
      .update(transactions)
      .set({
        tanggal: body.tanggal,
        jenisProdukId: body.jenisProdukId,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaranId: body.tipePembayaranId,
        updatedAt: new Date(),
      })
      .where(eq(transactions.id, Number(id)))

    const tx = await withJoins(Number(id))
    if (!tx) {
      return reply.status(404).send({ error: 'Transaction not found' })
    }
    return tx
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
