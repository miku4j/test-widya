import Fastify from 'fastify'
import { authPlugin } from './plugins/auth.js'
import { authRoutes } from './routes/auth.js'
import { transactionRoutes } from './routes/transactions.js'
import { optionsRoutes } from './routes/options.js'

export async function buildApp() {
  const app = Fastify({ logger: true })

  await app.register(authPlugin)
  await app.register(authRoutes, { prefix: '/auth' })
  await app.register(transactionRoutes, { prefix: '/transactions' })
  await app.register(optionsRoutes, { prefix: '/options' })

  return app
}
