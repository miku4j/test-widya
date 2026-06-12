import { z } from 'zod'

export const TransactionSchema = z.object({
  tanggal: z.preprocess(
    (arg: unknown) => {
      if (typeof arg === 'string' || arg instanceof Date) return new Date(arg)
      return arg
    },
    z.date({ required_error: 'Tanggal wajib diisi' }),
  ),
  jenisProdukId: z.number({ required_error: 'Pilih jenis produk' }).positive(),
  quantity: z.number({ required_error: 'Quantity wajib diisi' }).int().positive(),
  tipePembayaranId: z.number({ required_error: 'Pilih tipe pembayaran' }).positive(),
})

export type TransactionInput = z.infer<typeof TransactionSchema>
