<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'

const auth = useAuthStore()
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <Toolbar class="rounded-none border-none shadow-sm px-4">
      <template #start>
        <span class="text-xl font-semibold text-gray-800">Transaksi App</span>
      </template>
      <template #end>
        <Button
          v-if="auth.isAuthenticated"
          label="Logout"
          severity="secondary"
          size="small"
          @click="auth.logout()"
        />
      </template>
    </Toolbar>
    <main class="max-w-7xl mx-auto p-6">
      <router-view />
    </main>
  </div>
</template>
