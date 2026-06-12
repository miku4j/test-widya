<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import Message from 'primevue/message'
import { LoginSchema } from '@app/shared/schemas/auth'

const auth = useAuthStore()
const router = useRouter()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const errors = ref<{ username?: string; password?: string }>({})

async function handleLogin() {
  error.value = ''
  const validation = LoginSchema.safeParse({
    username: username.value,
    password: password.value,
  })
  if (!validation.success) {
    const fieldErrors: { username?: string; password?: string } = {}
    for (const issue of validation.error.issues) {
      const field = issue.path.join('.') as 'username' | 'password'
      if (!fieldErrors[field]) fieldErrors[field] = issue.message
    }
    errors.value = fieldErrors
    return
  }
  errors.value = {}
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
            <InputText id="username" v-model="username" placeholder="admin" fluid :invalid="!!errors.username" />
            <small v-if="errors.username" class="text-red-500">{{ errors.username }}</small>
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
              :invalid="!!errors.password"
            />
            <small v-if="errors.password" class="text-red-500">{{ errors.password }}</small>
          </div>

          <Button type="submit" label="Login" :loading="loading" class="mt-2" fluid />
        </form>
      </template>
    </Card>
  </div>
</template>
