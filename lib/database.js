// ═══════════════════════════════════════════════════════════
//  lib/database.js • database JSON lokal (ringan, atomic write)
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import config from '../config.js'

const file = path.resolve(config.dbFile)
let dirtyVersion = 0
let saveTask = null

const db = {
  dirty: false,
  data: {
    users: {},
    groups: {},
    settings: { mode: config.mode },
    stats: { commands: 0, startedAt: Date.now() }
  }
}

export function loadDB() {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  if (!fs.existsSync(file)) return db
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    db.data = {
      users: parsed.users || {},
      groups: parsed.groups || {},
      settings: { ...db.data.settings, ...(parsed.settings || {}) },
      stats: { ...db.data.stats, ...(parsed.stats || {}) }
    }
  } catch {
    // File rusak: simpan salinannya, mulai database baru
    try {
      fs.renameSync(file, `${file}.corrupt-${Date.now()}`)
    } catch {}
  }
  return db
}

export function markDirty() {
  db.dirty = true
  dirtyVersion++
}

export function saveDB(force = false) {
  if (!db.dirty && !force) return
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(db.data))
    fs.renameSync(tmp, file)
    db.dirty = false
  } catch (e) {
    console.error('[database] gagal menyimpan:', e.message)
  }
}

async function saveDBAsync() {
  if (!db.dirty) return
  if (saveTask) return saveTask
  const version = dirtyVersion
  const snapshot = JSON.stringify(db.data)
  const tmp = `${file}.tmp`
  saveTask = (async () => {
    try {
      await fs.promises.mkdir(path.dirname(file), { recursive: true })
      await fs.promises.writeFile(tmp, snapshot)
      await fs.promises.rename(tmp, file)
      if (dirtyVersion === version) db.dirty = false
    } catch (e) {
      console.error('[database] gagal menyimpan:', e.message)
    } finally {
      saveTask = null
    }
  })()
  return saveTask
}

export function startAutoSave(ms = 30000) {
  setInterval(() => { void saveDBAsync() }, ms).unref()
}

export const getSettings = () => db.data.settings

export function getUser(num) {
  return (db.data.users[num] ||= { name: '', commandCount: 0, lastSeen: 0, banned: false })
}

export function getGroup(jid) {
  return (db.data.groups[jid] ||= { antilink: false })
}

export default db
