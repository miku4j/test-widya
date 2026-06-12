import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const productTypes = pgTable('product_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  hargaSatuan: integer('harga_satuan').notNull().default(0),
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
  jenisProdukId: integer('jenis_produk_id')
    .notNull()
    .references(() => productTypes.id),
  quantity: integer('quantity').notNull(),
  hargaSatuan: integer('harga_satuan').notNull(),
  totalHarga: integer('total_harga').notNull(),
  tipePembayaranId: integer('tipe_pembayaran_id')
    .notNull()
    .references(() => paymentTypes.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const transactionsRelations = relations(transactions, ({ one }) => ({
  jenisProduk: one(productTypes, {
    fields: [transactions.jenisProdukId],
    references: [productTypes.id],
  }),
  tipePembayaran: one(paymentTypes, {
    fields: [transactions.tipePembayaranId],
    references: [paymentTypes.id],
  }),
}))
