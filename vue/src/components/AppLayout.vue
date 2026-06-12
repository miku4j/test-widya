<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { useDarkMode } from '@/composables/useDarkMode'
import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'

const auth = useAuthStore()
const { isDark, toggle } = useDarkMode()
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-black">
    <Toolbar class="rounded-none! px-4 border-x-0! dark:bg-gray-800 dark:text-gray-100">
      <template #start>
        <span class="text-xl font-semibold text-gray-800 dark:text-gray-100">Transaksi App</span>
      </template>
      <template #end>
        <div class="flex items-center gap-2">
          <Button
            :icon="isDark ? 'pi pi-sun' : 'pi pi-moon'"
            severity="secondary"
            text
            rounded
            size="small"
            @click="toggle"
          />
          <Button
            v-if="auth.isAuthenticated"
            label="Logout"
            severity="secondary"
            size="small"
            @click="auth.logout()"
          />
        </div>
      </template>
    </Toolbar>
    <main class="max-w-7xl mx-auto p-4 sm:p-6 dark:text-gray-100">
      <router-view />
    </main>
  </div>
</template>
