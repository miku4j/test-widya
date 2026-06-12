import { buildApp } from './app.js'
import { seed } from './db/seed.js'

async function main() {
  await seed()

  const app = await buildApp()

  try {
    await app.listen({ port: 3000, host: '0.0.0.0' })
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

main()
