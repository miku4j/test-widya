import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..', '..')
const envPath = path.join(root, '.env')

const secret = crypto.randomBytes(32).toString('hex')

let content = ''
try {
  content = fs.readFileSync(envPath, 'utf-8')
} catch {
  // .env doesn't exist yet
}

if (content.includes('JWT_SECRET=')) {
  content = content.replace(/JWT_SECRET=.*/, `JWT_SECRET=${secret}`)
} else {
  content += `JWT_SECRET=${secret}\n`
}

fs.writeFileSync(envPath, content.trimStart())
console.log(`JWT_SECRET written to ${envPath}`)
