import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core'

export const productTypes = pgTable('product_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const paymentTypes = pgTable('payment_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  kode: text('kode').notNull().unique(),
  tanggal: timestamp('tanggal').notNull(),
  jenisProduk: text('jenis_produk').notNull(),
  quantity: integer('quantity').notNull(),
  hargaSatuan: integer('harga_satuan').notNull(),
  totalHarga: integer('total_harga').notNull(),
  tipePembayaran: text('tipe_pembayaran').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})
