// Konfigurasi modul call: dibaca dari config.js (blok `call`), tanpa .env.
import config from '../../config.js'

const CALL = config.call || {}

// Semua nilai jadi string (seperti process.env); key yang kosong = undefined
export const ENV = Object.fromEntries(Object.entries(CALL).map(([k, v]) => [k, v == null || v === '' ? undefined : String(v)]))

export function readSetting(name) {
  return ENV[name] ?? ''
}
