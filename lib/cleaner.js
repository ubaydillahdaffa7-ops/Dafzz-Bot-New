// ═══════════════════════════════════════════════════════════
//  lib/cleaner.js • pembersih file sampah (Pterodactyl friendly)
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'

/**
 * Hapus file session sampah yang sudah lama tidak dipakai.
 * creds.json, pre-key-*, app-state-sync-* dan file lain TIDAK disentuh.
 */
export async function cleanSession(dir, { maxAgeDays = 3, prefixes = [] } = {}) {
  let count = 0
  let bytes = 0
  const limit = Date.now() - maxAgeDays * 86400 * 1000
  let names
  try {
    names = await fs.promises.readdir(dir)
  } catch (e) {
    if (e.code === 'ENOENT') return { count, bytes }
    throw e
  }

  for (const name of names) {
    if (name === 'creds.json') continue
    if (!prefixes.some((p) => name.startsWith(p))) continue
    const file = path.join(dir, name)
    try {
      const st = await fs.promises.stat(file)
      if (!st.isFile() || st.mtimeMs > limit) continue
      await fs.promises.rm(file, { force: true })
      bytes += st.size
      count++
    } catch {}
  }
  return { count, bytes }
}

/** Hapus file di folder tmp yang lebih tua dari maxAgeMs. */
export async function cleanTmp(dir, maxAgeMs = 10 * 60 * 1000) {
  let count = 0
  const limit = Date.now() - maxAgeMs
  let names
  try {
    names = await fs.promises.readdir(dir)
  } catch (e) {
    if (e.code === 'ENOENT') return count
    throw e
  }
  for (const name of names) {
    const file = path.join(dir, name)
    try {
      const st = await fs.promises.stat(file)
      if (st.isFile() && st.mtimeMs < limit) {
        await fs.promises.rm(file, { force: true })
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
