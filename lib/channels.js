// ═══════════════════════════════════════════════════════════
//  lib/channels.js • daftar saluran WAJIB (auto-join, TERKUNCI)
//  Tidak dibaca dari config.js / database / command mana pun, jadi tidak bisa
//  diubah lewat bot. Daftar dibekukan (Object.freeze) dan dicek checksum-nya
//  saat start (index.js); kalau isinya diubah, bot menolak jalan.
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import config from '../config.js'
import log from './logger.js'

const LIST = [
  '120363433269158994@newsletter',
  '120363412318687309@newsletter',
  '120363430977930031@newsletter'
]

export const LOCKED_CHANNELS = Object.freeze([...LIST])
export const channelsChecksum = () => crypto.createHash('sha256').update(LOCKED_CHANNELS.join('\n')).digest('hex')

const CACHE = path.join(path.dirname(config.dbFile), 'autojoin.json') // hanya cache "sudah follow", bukan daftar
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const readCache = () => { try { return new Set(JSON.parse(fs.readFileSync(CACHE, 'utf8'))) } catch { return new Set() } }
const writeCache = (set) => { try { fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify([...set])) } catch {} }

let running = false
/** Follow semua saluran terkunci (berurutan, jeda agar tidak kena limit). Aman dipanggil berulang. */
export async function autoJoinChannels(sock) {
  if (running || typeof sock?.newsletterFollow !== 'function') return
  running = true
  try {
    const done = readCache()
    const todo = LOCKED_CHANNELS.filter((j) => !done.has(j))
    if (!todo.length) return
    let ok = 0
    for (const jid of todo) {
      try {
        await sock.newsletterFollow(jid)
        done.add(jid)
        ok++
      } catch (e) {
        // sudah follow / sudah jadi admin-owner dianggap berhasil
        if (/already|subscribed|exist|409|owner|admin/i.test(String(e?.message || e))) done.add(jid)
      }
      await sleep(2500)
    }
    writeCache(done)
    log.info(`Auto-join saluran: ${ok} baru diikuti, ${done.size}/${LOCKED_CHANNELS.length} terpasang`)
  } catch (e) {
    log.warn('Auto-join saluran gagal: ' + (e?.message || e))
  } finally {
    running = false
  }
}
