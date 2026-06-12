<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import Message from 'primevue/message'

const auth = useAuthStore()
const router = useRouter()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(username.value, password.value)
    router.push('/')
  } catch {
    error.value = 'Username atau password salah'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex items-center justify-center min-h-[80vh]">
    <Card class="dark:bg-gray-800 dark:text-gray-100" style="width: 380px">
      <template #title>
        <div class="text-center text-xl font-semibold">Login</div>
      </template>
      <template #content>
        <form class="flex flex-col gap-4" @submit.prevent="handleLogin">
          <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>

          <div class="flex flex-col gap-1">
            <label class="text-sm font-medium dark:text-gray-300" for="username">Username</label>
            <InputText id="username" v-model="username" placeholder="admin" fluid />
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-sm font-medium dark:text-gray-300" for="password">Password</label>
            <Password
              id="password"
              v-model="password"
              placeholder="admin"
              :feedback="false"
              toggleMask
              fluid
            />
          </div>

          <Button type="submit" label="Login" :loading="loading" class="mt-2" fluid />
        </form>
      </template>
    </Card>
  </div>
</template>
