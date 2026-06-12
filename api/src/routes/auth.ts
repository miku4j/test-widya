import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { users } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', async (request, reply) => {
    const { username, password } = request.body as { username: string; password: string }

    const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)
    if (!user) {
      return reply.status(401).send({ error: 'Invalid credentials' })
    }

    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return reply.status(401).send({ error: 'Invalid credentials' })
    }

    const token = app.jwt.sign({ id: user.id, username: user.username })
    return { token }
  })
}
