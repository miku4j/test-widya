import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { transactions } from '../db/schema.js'
import { eq, and, gte, lte, desc } from 'drizzle-orm'
import crypto from 'node:crypto'

interface TransactionBody {
  tanggal: string
  jenis_produk: string
  quantity: number
  harga_satuan: number
  tipe_pembayaran: string
}

export async function transactionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', app.authenticate)

  app.get('/', async (request) => {
    const { startDate, endDate } = request.query as { startDate?: string; endDate?: string }

    const conditions = []
    if (startDate) conditions.push(gte(transactions.tanggal, new Date(startDate)))
    if (endDate) conditions.push(lte(transactions.tanggal, new Date(endDate)))

    const data = await db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.tanggal))

    return { data, total: data.length }
  })

  app.post('/', async (request, reply) => {
    const body = request.body as TransactionBody
    const quantity = Number(body.quantity)
    const hargaSatuan = Number(body.harga_satuan)
    const totalHarga = quantity * hargaSatuan
    const kode = `T-${crypto.randomUUID().slice(0, 8)}`

    const [created] = await db
      .insert(transactions)
      .values({
        kode,
        tanggal: new Date(body.tanggal),
        jenisProduk: body.jenis_produk,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaran: body.tipe_pembayaran,
      })
      .returning()

    return reply.status(201).send(created)
  })

  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = request.body as TransactionBody
    const quantity = Number(body.quantity)
    const hargaSatuan = Number(body.harga_satuan)
    const totalHarga = quantity * hargaSatuan

    const [updated] = await db
      .update(transactions)
      .set({
        tanggal: new Date(body.tanggal),
        jenisProduk: body.jenis_produk,
        quantity,
        hargaSatuan,
        totalHarga,
        tipePembayaran: body.tipe_pembayaran,
        updatedAt: new Date(),
      })
      .where(eq(transactions.id, Number(id)))
      .returning()

    if (!updated) {
      return reply.status(404).send({ error: 'Transaction not found' })
    }
    return updated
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
