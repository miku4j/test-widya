<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import DatePicker from 'primevue/datepicker'
import Button from 'primevue/button'
import { useOptionsStore } from '@/stores/options'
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
const jenisProduk = ref<string>('')
const quantity = ref<number>(0)
const hargaSatuan = ref<number>(0)
const tipePembayaran = ref<string>('')

const totalHarga = ref(0)

function calculateTotal() {
  totalHarga.value = (quantity.value || 0) * (hargaSatuan.value || 0)
}

watch([quantity, hargaSatuan], calculateTotal)

function reset() {
  tanggal.value = new Date()
  jenisProduk.value = ''
  quantity.value = 0
  hargaSatuan.value = 0
  tipePembayaran.value = ''
  totalHarga.value = 0
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      optionsStore.fetch()
      if (props.transaction) {
        tanggal.value = new Date(props.transaction.tanggal)
        jenisProduk.value = props.transaction.jenis_produk
        quantity.value = props.transaction.quantity
        hargaSatuan.value = props.transaction.harga_satuan
        tipePembayaran.value = props.transaction.tipe_pembayaran
        calculateTotal()
      } else {
        reset()
      }
    }
  },
)

function submit() {
  emit('save', {
    tanggal: tanggal.value.toISOString(),
    jenis_produk: jenisProduk.value,
    quantity: quantity.value,
    harga_satuan: hargaSatuan.value,
    tipe_pembayaran: tipePembayaran.value,
  })
}
</script>

<template>
  <Dialog
    :visible="visible"
    :header="transaction ? 'Edit Transaksi' : 'Tambah Transaksi'"
    modal
    dismissable-mask
    :style="{ width: '480px' }"
    @update:visible="$emit('close')"
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Tanggal</label>
        <DatePicker v-model="tanggal" showIcon fluid />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Jenis Produk</label>
        <Select
          v-model="jenisProduk"
          :options="optionsStore.jenisProdukOptions"
          option-label="label"
          option-value="value"
          placeholder="Pilih jenis produk"
          fluid
        />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Quantity</label>
        <InputNumber v-model="quantity" :min="0" fluid @input="calculateTotal" />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Harga Satuan</label>
        <InputNumber
          v-model="hargaSatuan"
          :min="0"
          :useGrouping="false"
          fluid
          @input="calculateTotal"
        />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Total Harga</label>
        <InputNumber
          :modelValue="totalHarga"
          :min="0"
          disabled
          fluid
        />
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-sm font-medium">Tipe Pembayaran</label>
        <Select
          v-model="tipePembayaran"
          :options="optionsStore.tipePembayaranOptions"
          option-label="label"
          option-value="value"
          placeholder="Pilih tipe pembayaran"
          fluid
        />
      </div>
    </div>

    <template #footer>
      <Button label="Batal" severity="secondary" @click="$emit('close')" />
      <Button
        label="Simpan"
        :disabled="!jenisProduk || !tipePembayaran || quantity <= 0 || hargaSatuan <= 0"
        @click="submit"
      />
    </template>
  </Dialog>
</template>
