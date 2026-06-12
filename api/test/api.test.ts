import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execSync } from 'node:child_process'
import { buildApp } from '../src/app.js'
import { seed } from '../src/db/seed.js'
import { pool } from '../src/db/connection.js'

let app: Awaited<ReturnType<typeof buildApp>>

beforeAll(async () => {
  execSync('npx drizzle-kit push', {
    stdio: 'inherit',
    env: { ...process.env },
    cwd: process.cwd(),
  })
  await seed()
  app = await buildApp()
  await app.ready()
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

  it('should reject unauthenticated request', async () => {
    const res = await app.inject({ method: 'GET', url: '/transactions' })
    expect(res.statusCode).toBe(401)
  })

  it('should create a transaction', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/transactions',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        tanggal: '2026-06-11T10:00:00.000Z',
        jenisProdukId: 1,
        quantity: 2,
        tipePembayaranId: 1,
      },
    })
    expect(res.statusCode).toBe(201)
    const body = res.json()
    expect(body).toHaveProperty('id')
    expect(body.kode).toMatch(/^T-/)
    expect(body.totalHarga).toBe(40000)
    expect(body.jenisProduk).toBe('Oli')
    expect(body.tipePembayaran).toBe('Gopay')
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

  it('should update a transaction', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: `/transactions/${transactionId}`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        tanggal: '2026-06-11T10:00:00.000Z',
        jenisProdukId: 2,
        quantity: 3,
        tipePembayaranId: 3,
      },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().jenisProduk).toBe('Tambal Ban')
    expect(res.json().tipePembayaran).toBe('Shopee')
    expect(res.json().totalHarga).toBe(30000)
  })

  it('should delete a transaction', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: `/transactions/${transactionId}`,
      headers: { authorization: `Bearer ${token}` },
    })
    expect(res.statusCode).toBe(204)
  })
})
