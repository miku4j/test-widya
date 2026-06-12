import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { execSync } from 'node:child_process'
import { buildApp } from '../src/app.js'
import { seed } from '../src/db/seed.js'
import { db } from '../src/db/connection.js'
import { pool } from '../src/db/connection.js'
import { transactions, productTypes, paymentTypes } from '../src/db/schema.js'
import { eq } from 'drizzle-orm'

let app: Awaited<ReturnType<typeof buildApp>>
let productA: { id: number; name: string; hargaSatuan: number }
let productB: { id: number; name: string; hargaSatuan: number }
let paymentA: { id: number; name: string }
let paymentB: { id: number; name: string }

beforeAll(async () => {
  execSync('npx drizzle-kit push --force', {
    stdio: 'pipe',
    env: { ...process.env },
    cwd: process.cwd(),
  })
  await seed()
  app = await buildApp()
  await app.ready()

  const [products, payments] = await Promise.all([
    db.select().from(productTypes),
    db.select().from(paymentTypes),
  ])
  productA = products[0]
  productB = products[1]
  paymentA = payments[0]
  paymentB = payments[1]
})

afterAll(async () => {
  await app.close()
  await pool.end()
})

describe('Auth', () => {
  it('should login with valid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@admin.com', password: 'admin' },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toHaveProperty('token')
  })

  it('should reject invalid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@admin.com', password: 'wrong' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('should reject unknown email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'unknown@test.com', password: 'admin' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('should return 400 for empty body', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {},
    })
    expect(res.statusCode).toBe(400)
    expect(res.json()).toHaveProperty('errors')
    expect(res.json().errors.length).toBeGreaterThanOrEqual(2)
  })

  it('should return 400 for missing email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { password: 'admin' },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
    )
  })

  it('should return 400 for missing password', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@admin.com' },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
    )
  })

  it('should return 400 for invalid email format', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'not-an-email', password: 'admin' },
    })
    expect(res.statusCode).toBe(400)
    expect(res.json().errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email', message: 'Format email tidak valid' }),
      ]),
    )
  })
})

describe('Options', () => {
  let token: string

  beforeAll(async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@admin.com', password: 'admin' },
    })
    token = res.json().token
  })

  it('should reject unauthenticated request', async () => {
    const res = await app.inject({ method: 'GET', url: '/options' })
    expect(res.statusCode).toBe(401)
  })

  it('should reject malformed token', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/options',
      headers: { authorization: 'Bearer invalid-token' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('should reject expired-style token format', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/options',
      headers: { authorization: '' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('should return product and payment options', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/options',
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body).toHaveProperty('jenisProduk')
    expect(body).toHaveProperty('tipePembayaran')
    expect(body.jenisProduk.length).toBeGreaterThanOrEqual(3)
    expect(body.tipePembayaran.length).toBeGreaterThanOrEqual(4)
    expect(body.jenisProduk[0]).toHaveProperty('label')
    expect(body.jenisProduk[0]).toHaveProperty('value')
    expect(body.jenisProduk[0]).toHaveProperty('hargaSatuan')
  })
})

describe('Transactions', () => {
  let token: string
  let transactionId: number

  beforeAll(async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'admin@admin.com', password: 'admin' },
    })
    token = res.json().token
  })

  afterEach(async () => {
    if (transactionId) {
      await db.delete(transactions).where(eq(transactions.id, transactionId))
      transactionId = 0
    }
  })

  it('should reject unauthenticated request', async () => {
    const res = await app.inject({ method: 'GET', url: '/transactions' })
    expect(res.statusCode).toBe(401)
  })

  describe('Validation', () => {
    it('should return 400 for empty body', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {},
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors.length).toBeGreaterThanOrEqual(3)
    })

    it('should return 400 for missing tanggal', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          jenisProdukId: productA.id,
          quantity: 1,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'tanggal', message: 'Tanggal wajib diisi' }),
        ]),
      )
    })

    it('should return 400 for missing jenisProdukId', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          quantity: 1,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'jenisProdukId', message: 'Pilih jenis produk' }),
        ]),
      )
    })

    it('should return 400 for missing tipePembayaranId', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 1,
        },
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'tipePembayaranId', message: 'Pilih tipe pembayaran' }),
        ]),
      )
    })

    it('should return 400 for quantity less than 1', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 0,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'quantity', message: 'Quantity minimal 1' }),
        ]),
      )
    })

    it('should return 400 for invalid product type', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: 9999,
          quantity: 1,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(400)
      expect(res.json().errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'jenisProdukId', message: 'Invalid product type' }),
        ]),
      )
    })
  })

  describe('CRUD', () => {
    it('should create a transaction', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 2,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(201)
      const body = res.json()
      expect(body).toHaveProperty('id')
      expect(body.kode).toMatch(/^T-/)
      expect(body.totalHarga).toBe(productA.hargaSatuan * 2)
      expect(body.jenisProduk).toBe(productA.name)
      expect(body.tipePembayaran).toBe(paymentA.name)
      transactionId = body.id
    })

    it('should list transactions', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().total).toBeGreaterThanOrEqual(1)
      expect(res.json().data[0]).toHaveProperty('jenisProdukId')
      expect(res.json().data[0]).toHaveProperty('jenisProduk')
    })

    it('should filter transactions by date', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/transactions?startDate=2026-01-01&endDate=2026-12-31',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data.length).toBeGreaterThanOrEqual(1)
    })

    it('should return empty results for out-of-range date', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/transactions?startDate=2020-01-01&endDate=2020-12-31',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data.length).toBe(0)
      expect(res.json().total).toBe(0)
    })

    it('should paginate transactions', async () => {
      const page1 = await app.inject({
        method: 'GET',
        url: '/transactions?page=1&limit=5',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(page1.statusCode).toBe(200)
      expect(page1.json().data.length).toBe(5)
      expect(page1.json().total).toBeGreaterThanOrEqual(5)

      const page2 = await app.inject({
        method: 'GET',
        url: '/transactions?page=2&limit=5',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(page2.statusCode).toBe(200)
      expect(page2.json().data.length).toBe(5)
      expect(page2.json().data[0].id).not.toBe(page1.json().data[0].id)
    })

    it('should respect limit parameter', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/transactions?limit=3',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(200)
      expect(res.json().data.length).toBe(3)
    })

    it('should create then update a transaction', async () => {
      const createRes = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 2,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(createRes.statusCode).toBe(201)
      const created = createRes.json()
      transactionId = created.id

      const updateRes = await app.inject({
        method: 'PUT',
        url: `/transactions/${transactionId}`,
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productB.id,
          quantity: 3,
          tipePembayaranId: paymentB.id,
        },
      })
      expect(updateRes.statusCode).toBe(200)
      expect(updateRes.json().jenisProduk).toBe(productB.name)
      expect(updateRes.json().tipePembayaran).toBe(paymentB.name)
      expect(updateRes.json().totalHarga).toBe(productB.hargaSatuan * 3)
    })

    it('should return 404 for updating non-existent transaction', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: '/transactions/999999',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 1,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(res.statusCode).toBe(404)
    })

    it('should create then delete a transaction', async () => {
      const createRes = await app.inject({
        method: 'POST',
        url: '/transactions',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          tanggal: '2026-06-11T10:00:00.000Z',
          jenisProdukId: productA.id,
          quantity: 1,
          tipePembayaranId: paymentA.id,
        },
      })
      expect(createRes.statusCode).toBe(201)
      const created = createRes.json()
      transactionId = created.id

      const deleteRes = await app.inject({
        method: 'DELETE',
        url: `/transactions/${transactionId}`,
        headers: { authorization: `Bearer ${token}` },
      })
      expect(deleteRes.statusCode).toBe(204)
      transactionId = 0
    })

    it('should return 404 for deleting non-existent transaction', async () => {
      const res = await app.inject({
        method: 'DELETE',
        url: '/transactions/999999',
        headers: { authorization: `Bearer ${token}` },
      })
      expect(res.statusCode).toBe(404)
    })
  })
})
