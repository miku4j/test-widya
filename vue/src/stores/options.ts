import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/services/api'

export interface Option {
  label: string
  value: number
  hargaSatuan: number
}

interface OptionsResponse {
  jenisProduk: Option[]
  tipePembayaran: Option[]
}

export const useOptionsStore = defineStore('options', () => {
  const jenisProdukOptions = ref<Option[]>([])
  const tipePembayaranOptions = ref<Option[]>([])
  const loaded = ref(false)

  async function fetch() {
    if (loaded.value) return
    try {
      const { data } = await api.get<OptionsResponse>('/options')
      jenisProdukOptions.value = data.jenisProduk
      tipePembayaranOptions.value = data.tipePembayaran
      loaded.value = true
    } catch {
      jenisProdukOptions.value = []
      tipePembayaranOptions.value = []
    }
  }

  function reset() {
    jenisProdukOptions.value = []
    tipePembayaranOptions.value = []
    loaded.value = false
  }

  return { jenisProdukOptions, tipePembayaranOptions, loaded, fetch, reset }
})
