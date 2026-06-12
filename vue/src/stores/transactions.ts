import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export interface Transaction {
  id: number
  kode: string
  tanggal: string
  jenisProdukId: number
  jenis_produk: string
  quantity: number
  harga_satuan: number
  total_harga: number
  tipePembayaranId: number
  tipe_pembayaran: string
  created_at: string
  updated_at: string
}

export interface TransactionPayload {
  tanggal: string
  jenisProdukId: number
  quantity: number
  harga_satuan: number
  tipePembayaranId: number
}

export const useTransactionsStore = defineStore('transactions', () => {
  const items = ref<Transaction[]>([])
  const total = ref(0)
  const loading = ref(false)

  async function fetch(params?: { startDate?: string; endDate?: string }) {
    loading.value = true
    try {
      const { data } = await api.get('/transactions', { params })
      items.value = data.data
      total.value = data.total
    } finally {
      loading.value = false
    }
  }

  async function create(payload: TransactionPayload) {
    const { data } = await api.post('/transactions', payload)
    items.value.unshift(data)
    total.value++
    return data as Transaction
  }

  async function update(id: number, payload: TransactionPayload) {
    const { data } = await api.put(`/transactions/${id}`, payload)
    const idx = items.value.findIndex((t) => t.id === id)
    if (idx !== -1) items.value[idx] = data
    return data as Transaction
  }

  async function remove(id: number) {
    await api.delete(`/transactions/${id}`)
    items.value = items.value.filter((t) => t.id !== id)
    total.value--
  }

  return { items, total, loading, fetch, create, update, remove }
})
