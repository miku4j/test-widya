import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgres://app:app@localhost:5432/app_test',
      JWT_SECRET: 'test-secret',
    },
  },
})
