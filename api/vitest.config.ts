import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@app/shared': path.resolve(__dirname, '../shared/src'),
    },
  },
  test: {
    env: {
      DATABASE_URL: 'postgres://app:app@localhost:5432/app_test',
      JWT_SECRET: 'test-secret',
    },
  },
})
