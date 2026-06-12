<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Tag from 'primevue/tag'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import Toast from 'primevue/toast'
import { useTransactionsStore } from '@/stores/transactions'
import { useOptionsStore } from '@/stores/options'
import TransactionDialog from '@/components/TransactionDialog.vue'
import type { Transaction, TransactionPayload } from '@/stores/transactions'

const store = useTransactionsStore()
const optionsStore = useOptionsStore()
const confirm = useConfirm()
const toast = useToast()

const tagColors = [
  'hsla(0, 100%, 50%, 0.1)',
  'hsla(45, 100%, 50%, 0.1)',
  'hsla(90, 100%, 50%, 0.1)',
  'hsla(135, 100%, 50%, 0.1)',
  'hsla(180, 100%, 50%, 0.1)',
  'hsla(225, 100%, 50%, 0.1)',
  'hsla(270, 100%, 50%, 0.1)',
  'hsla(315, 100%, 50%, 0.1)',
]

const productColorMap = computed(() => {
  const map: Record<string, string> = {}
  optionsStore.jenisProdukOptions.forEach((opt, i) => {
    map[opt.label] = tagColors[i % tagColors.length]!
  })
  return map
})

const paymentColorMap = computed(() => {
  const map: Record<string, string> = {}
  optionsStore.tipePembayaranOptions.forEach((opt, i) => {
    map[opt.label] = tagColors[(i + 4) % tagColors.length]!
  })
  return map
})

const startDate = ref<Date>()
const endDate = ref<Date>()
const showDialog = ref(false)
const editingTransaction = ref<Transaction | null>(null)
const firstRow = ref(0)
const rows = ref(10)
const sortField = ref('tanggal')
const sortOrder = ref(-1)

onMounted(() => {
  optionsStore.fetch()
  load()
})

async function load() {
  const params: {
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
    sortField?: string
    sortOrder?: string
  } = {}
  if (startDate.value) params.startDate = startDate.value.toISOString()
  if (endDate.value) params.endDate = endDate.value.toISOString()
  params.page = Math.floor(firstRow.value / rows.value) + 1
  params.limit = rows.value
  params.sortField = sortField.value
  params.sortOrder = sortOrder.value === -1 ? 'desc' : 'asc'
  await store.fetch(params)
}

function onPage(event: { first: number; rows: number }) {
  firstRow.value = event.first
  rows.value = event.rows
  load()
}

function onSort(event: any) {
  firstRow.value = 0
  sortField.value = typeof event.sortField === 'string' ? event.sortField : 'tanggal'
  sortOrder.value = event.sortOrder ?? -1
  load()
}

function openCreate() {
  editingTransaction.value = null
  showDialog.value = true
}

function openEdit(tx: Transaction) {
  editingTransaction.value = tx
  showDialog.value = true
}

async function handleSave(payload: TransactionPayload) {
  try {
    if (editingTransaction.value) {
      await store.update(editingTransaction.value.id, payload)
      toast.add({
        severity: 'success',
        summary: 'Berhasil',
        detail: 'Transaksi diperbarui',
        life: 3000,
      })
    } else {
      await store.create(payload)
      toast.add({
        severity: 'success',
        summary: 'Berhasil',
        detail: 'Transaksi dibuat',
        life: 3000,
      })
    }
    showDialog.value = false
    load()
  } catch {
    toast.add({ severity: 'error', summary: 'Gagal', detail: 'Terjadi kesalahan', life: 3000 })
  }
}

function confirmDelete(tx: Transaction) {
  confirm.require({
    message: `Hapus transaksi ${tx.kode}?`,
    header: 'Konfirmasi Hapus',
    icon: 'pi pi-exclamation-triangle',
    rejectLabel: 'Batal',
    acceptLabel: 'Hapus',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await store.remove(tx.id)
        toast.add({
          severity: 'success',
          summary: 'Berhasil',
          detail: 'Transaksi dihapus',
          life: 3000,
        })
        load()
      } catch {
        toast.add({ severity: 'error', summary: 'Gagal', detail: 'Terjadi kesalahan', life: 3000 })
      }
    },
  })
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID').format(value)
}

function formatDate(value: string) {
  const d = new Date(value)
  const date = d.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })
  const time = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  return `${date}, ${time}`
}
</script>

<template>
  <Toast />
  <ConfirmDialog />

  <div class="flex flex-col gap-4">
    <div class="flex flex-row items-start sm:items-center justify-between gap-2">
      <h1 class="text-2xl font-bold text-gray-800 dark:text-gray-100">Transaksi</h1>
      <Button label="Tambah Transaksi" icon="pi pi-plus" @click="openCreate" />
    </div>

    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-wrap">
      <DatePicker v-model="startDate" placeholder="Dari tanggal" showIcon :maxDate="endDate" fluid />
      <DatePicker v-model="endDate" placeholder="Sampai tanggal" showIcon :minDate="startDate" fluid />
      <div class="flex gap-2">
        <Button label="Filter" severity="secondary" @click="load" />
        <Button
          label="Reset"
          severity="secondary"
          text
          @click="
            () => {
              startDate = undefined
              endDate = undefined
              load()
            }
          "
        />
      </div>
    </div>

    <DataTable
      v-model:first="firstRow"
      v-model:rows="rows"
      :value="store.items"
      :totalRecords="store.total"
      :loading="store.loading"
      lazy
      stripedRows
      paginator
      :rowsPerPageOptions="[5, 10, 25, 50]"
      :sortField="sortField"
      :sortOrder="sortOrder"
      scrollable
      scrollHeight="flex"
      class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
      @page="onPage"
      @sort="onSort"
    >
      <Column header="#" style="width: 50px">
        <template #body="{ index }">
          {{ firstRow + index + 1 }}
        </template>
      </Column>
      <Column field="kode" header="Kode" sortable style="min-width: 140px" />
      <Column field="tanggal" header="Tanggal" sortable style="min-width: 160px">
        <template #body="{ data }">
          {{ formatDate(data.tanggal) }}
        </template>
      </Column>
      <Column field="jenisProduk" header="Jenis Produk" style="min-width: 140px">
        <template #body="{ data }">
          <Tag
            class="font-normal! text-inherit!"
            :value="data.jenisProduk"
            :style="{ backgroundColor: productColorMap[data.jenisProduk] }"
          />
        </template>
      </Column>
      <Column field="quantity" header="Quantity" sortable style="width: 100px" />
      <Column field="hargaSatuan" header="Harga Satuan" sortable style="min-width: 130px">
        <template #body="{ data }"> Rp {{ formatCurrency(data.hargaSatuan) }} </template>
      </Column>
      <Column field="totalHarga" header="Total Harga" sortable style="min-width: 130px">
        <template #body="{ data }"> Rp {{ formatCurrency(data.totalHarga) }} </template>
      </Column>
      <Column field="tipePembayaran" header="Pembayaran" style="min-width: 120px">
        <template #body="{ data }">
          <Tag
            class="font-normal! text-inherit!"
            :value="data.tipePembayaran"
            :style="{ backgroundColor: paymentColorMap[data.tipePembayaran] }"
          />
        </template>
      </Column>
      <Column header="Aksi" style="width: 120px">
        <template #body="{ data }">
          <div class="flex gap-1">
            <Button
              icon="pi pi-pencil"
              severity="info"
              text
              rounded
              size="small"
              @click="openEdit(data)"
            />
            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              @click="confirmDelete(data)"
            />
          </div>
        </template>
      </Column>
    </DataTable>
  </div>

  <TransactionDialog
    :visible="showDialog"
    :transaction="editingTransaction"
    @close="showDialog = false"
    @save="handleSave"
  />
</template>
