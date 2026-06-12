import { FastifyInstance } from 'fastify'
import { db } from '../db/connection.js'
import { users } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { LoginSchema } from '@app/shared/schemas/auth.js'

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', async (request, reply) => {
    const validation = LoginSchema.safeParse(request.body)
    if (!validation.success) {
      return reply.status(400).send({
        errors: validation.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      })
    }

    const { username, password } = validation.data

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
