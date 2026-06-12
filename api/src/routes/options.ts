import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { productTypes, paymentTypes } from '../db/schema.js'

interface ProductItem {
  label: string
  value: number
  hargaSatuan: number
}

interface PaymentItem {
  label: string
  value: number
}

interface OptionsResponse {
  jenisProduk: ProductItem[]
  tipePembayaran: PaymentItem[]
}

export async function optionsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', app.authenticate)

  app.get('/', async (): Promise<OptionsResponse> => {
    const [products, payments] = await Promise.all([
      db.select().from(productTypes).orderBy(productTypes.id),
      db.select().from(paymentTypes).orderBy(paymentTypes.id),
    ])

    return {
      jenisProduk: products.map((p) => ({
        label: p.name,
        value: p.id,
        hargaSatuan: p.hargaSatuan,
      })),
      tipePembayaran: payments.map((p) => ({ label: p.name, value: p.id })),
    }
  })
}
