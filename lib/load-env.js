import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const envFile = path.join(root, '..', '.env')

// Panel/Termux can start the bot with either npm scripts or node index.js.
// Existing process environment variables take precedence over values in .env.
if (typeof process.loadEnvFile === 'function' && fs.existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile)
  } catch (error) {
    console.error('[ENV] Gagal memuat .env:', error.message)
  }
}
