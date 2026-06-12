import { z } from 'zod'

export const TransactionSchema = z.object({
  tanggal: z.preprocess(
    (arg: unknown) => {
      if (typeof arg === 'string' || arg instanceof Date) return new Date(arg)
      return arg
    },
    z.date({ required_error: 'Tanggal wajib diisi' }),
  ),
  jenisProdukId: z.number({ required_error: 'Pilih jenis produk' }).min(1, 'Pilih jenis produk'),
  quantity: z.number({ required_error: 'Quantity wajib diisi' }).int().min(1, 'Quantity minimal 1'),
  tipePembayaranId: z.number({ required_error: 'Pilih tipe pembayaran' }).min(1, 'Pilih tipe pembayaran'),
})

export type TransactionInput = z.infer<typeof TransactionSchema>
