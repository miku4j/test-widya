import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import fjwt from '@fastify/jwt'
import fp from 'fastify-plugin'

export const authPlugin = fp(async (app: FastifyInstance) => {
  await app.register(fjwt, { secret: process.env.JWT_SECRET || 'dev-secret' })

  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify()
    } catch {
      reply.status(401).send({ error: 'Unauthorized' })
    }
  })
})

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}
