<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import { useOptionsStore } from '@/stores/options'
import { TransactionSchema } from '@app/shared/schemas/transaction'
import type { Transaction, TransactionPayload } from '@/stores/transactions'

const optionsStore = useOptionsStore()

const props = defineProps<{
  visible: boolean
  transaction?: Transaction | null
}>()

const emit = defineEmits<{
  close: []
  save: [payload: TransactionPayload]
}>()

const tanggal = ref<Date>(new Date())
const jenisProdukId = ref<number>(0)
const quantity = ref<number>(0)
const hargaSatuan = ref<number>(0)
const tipePembayaranId = ref<number>(0)

const totalHarga = ref(0)
const errors = ref<Record<string, string>>({})

function calculateTotal() {
  totalHarga.value = (quantity.value || 0) * (hargaSatuan.value || 0)
}

watch(jenisProdukId, (id) => {
  const option = optionsStore.jenisProdukOptions.find((o) => o.value === id)
  if (option) hargaSatuan.value = option.hargaSatuan
})

watch([quantity, hargaSatuan], calculateTotal)

function reset() {
  tanggal.value = new Date()
  jenisProdukId.value = 0
  quantity.value = 0
  hargaSatuan.value = 0
  tipePembayaranId.value = 0
  totalHarga.value = 0
  errors.value = {}
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      optionsStore.fetch()
      if (props.transaction) {
        tanggal.value = new Date(props.transaction.tanggal)
        jenisProdukId.value = props.transaction.jenisProdukId
        quantity.value = props.transaction.quantity
        hargaSatuan.value = props.transaction.hargaSatuan
        tipePembayaranId.value = props.transaction.tipePembayaranId
        calculateTotal()
      } else {
        reset()
      }
    }
  },
)

function validate() {
  errors.value = {}
  const result = TransactionSchema.safeParse({
    tanggal: tanggal.value,
    jenisProdukId: jenisProdukId.value,
    quantity: quantity.value,
    tipePembayaranId: tipePembayaranId.value,
  })
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0] as string
      if (!errors.value[key]) errors.value[key] = issue.message
    }
    return false
  }
  return true
}

function submit() {
  if (!validate()) return
  emit('save', {
    tanggal: tanggal.value.toISOString(),
    jenisProdukId: jenisProdukId.value,
    quantity: quantity.value,
    tipePembayaranId: tipePembayaranId.value,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    :header="transaction ? 'Edit Transaksi' : 'Tambah Transaksi'"
    modal
    dismissable-mask
    :style="{ width: 'min(480px, 95vw)' }"
    @update:visible="$emit('close')"
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Tanggal</label>
        <DatePicker v-model="tanggal" showIcon showTime hourFormat="24" fluid :invalid="!!errors.tanggal" />
        <small v-if="errors.tanggal" class="text-red-500">{{ errors.tanggal }}</small>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Jenis Produk</label>
        <Select
          v-model="jenisProdukId"
          :options="optionsStore.jenisProdukOptions"
          option-label="label"
          option-value="value"
          placeholder="Pilih jenis produk"
          fluid
          :invalid="!!errors.jenisProdukId"
        />
        <small v-if="errors.jenisProdukId" class="text-red-500">{{ errors.jenisProdukId }}</small>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Quantity</label>
        <InputNumber v-model="quantity" :min="0" fluid :invalid="!!errors.quantity" @input="calculateTotal" />
        <small v-if="errors.quantity" class="text-red-500">{{ errors.quantity }}</small>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Harga Satuan</label>
        <InputNumber :modelValue="hargaSatuan" :min="0" disabled fluid />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Total Harga</label>
        <InputNumber :modelValue="totalHarga" :min="0" disabled fluid />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Tipe Pembayaran</label>
        <Select
          v-model="tipePembayaranId"
          :options="optionsStore.tipePembayaranOptions"
          option-label="label"
          option-value="value"
          placeholder="Pilih tipe pembayaran"
          fluid
          :invalid="!!errors.tipePembayaranId"
        />
        <small v-if="errors.tipePembayaranId" class="text-red-500">{{ errors.tipePembayaranId }}</small>
      </div>
    </div>

    <template #footer>
      <Button label="Batal" severity="secondary" @click="$emit('close')" />
      <Button label="Simpan" @click="submit" />
    </template>
  </Dialog>
</template>
