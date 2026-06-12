import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export interface Transaction {
  id: number
  kode: string
  tanggal: string
  jenisProdukId: number
  jenisProduk: string
  quantity: number
  hargaSatuan: number
  totalHarga: number
  tipePembayaranId: number
  tipePembayaran: string
  createdAt: string
  updatedAt: string
}

export interface TransactionPayload {
  tanggal: string
  jenisProdukId: number
  quantity: number
  tipePembayaranId: number
}

export const useTransactionsStore = defineStore('transactions', () => {
  const items = ref<Transaction[]>([])
  const total = ref(0)
  const loading = ref(false)

  async function fetch(params?: {
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
    sortField?: string
    sortOrder?: string
  }) {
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
    return data as Transaction
  }

  async function update(id: number, payload: TransactionPayload) {
    const { data } = await api.put(`/transactions/${id}`, payload)
    return data as Transaction
  }

  async function remove(id: number) {
    await api.delete(`/transactions/${id}`)
  }

  return { items, total, loading, fetch, create, update, remove }
})
