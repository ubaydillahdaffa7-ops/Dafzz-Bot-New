// ═══════════════════════════════════════════════════════════
//  lib/cleaner.js • pembersih file sampah (Pterodactyl friendly)
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'

/**
 * Hapus file session sampah yang sudah lama tidak dipakai.
 * creds.json, pre-key-*, app-state-sync-* dan file lain TIDAK disentuh.
 */
export function cleanSession(dir, { maxAgeDays = 3, prefixes = [] } = {}) {
  let count = 0
  let bytes = 0
  if (!fs.existsSync(dir)) return { count, bytes }
  const limit = Date.now() - maxAgeDays * 86400 * 1000

  for (const name of fs.readdirSync(dir)) {
    if (name === 'creds.json') continue
    if (!prefixes.some((p) => name.startsWith(p))) continue
    const file = path.join(dir, name)
    try {
      const st = fs.statSync(file)
      if (!st.isFile() || st.mtimeMs > limit) continue
      bytes += st.size
      fs.rmSync(file, { force: true })
      count++
    } catch {}
  }
  return { count, bytes }
}

/** Hapus file di folder tmp yang lebih tua dari maxAgeMs. */
export function cleanTmp(dir, maxAgeMs = 10 * 60 * 1000) {
  let count = 0
  if (!fs.existsSync(dir)) return count
  const limit = Date.now() - maxAgeMs
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name)
    try {
      const st = fs.statSync(file)
      if (st.isFile() && st.mtimeMs < limit) {
        fs.rmSync(file, { force: true })
        count++
      }
    } catch {}
  }
  return count
}

/** Hapus seluruh folder session (dipakai saat logout / perlu pairing ulang). */
export function wipeSession(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true })
  } catch {}
}
