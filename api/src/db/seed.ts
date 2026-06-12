import { db } from './connection.js'
import { users } from './schema.js'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

export async function seed() {
  const existing = await db.select().from(users).where(eq(users.username, 'admin')).limit(1)
  if (existing.length > 0) return

  const hashed = await bcrypt.hash('admin', 10)
  await db.insert(users).values({ username: 'admin', password: hashed })
}
