import { getSettings, markDirty, saveDB } from './database.js'

const SESSION_MS = 60 * 60 * 1000

function sessions() {
  const settings = getSettings()
  if (!Array.isArray(settings.confesSessions)) settings.confesSessions = []
  return settings.confesSessions
}

function persist() {
  markDirty()
  saveDB()
}

function prune(now = Date.now()) {
  const list = sessions()
  const kept = list.filter((s) => !s.expiresAt || s.expiresAt > now)
  if (kept.length !== list.length) {
    getSettings().confesSessions = kept
    persist()
  }
  return kept
}

// Hapus sesi yang melewati batas waktu tanpa menunggu pesan berikutnya.
setInterval(() => prune(), 30 * 1000).unref()

export function createConfesSession({ senderJid, targetJid, ownerExempt = false }) {
  const list = prune()
  const sender = String(senderJid || '').split(':')[0]
  const target = String(targetJid || '').split(':')[0]
  if (!sender || !target || sender === target) throw new Error('Nomor sesi confess tidak valid.')
  if (list.some((s) => s.senderJid === sender || s.targetJid === sender || s.senderJid === target || s.targetJid === target)) {
    throw new Error('Salah satu nomor masih memiliki sesi confess aktif. Tunggu sesi selesai terlebih dahulu.')
  }
  const now = Date.now()
  const session = {
    id: `cf_${now}_${Math.random().toString(36).slice(2, 9)}`,
    senderJid: sender,
    targetJid: target,
    createdAt: now,
    expiresAt: ownerExempt ? 0 : now + SESSION_MS,
    ownerExempt: !!ownerExempt
  }
  getSettings().confesSessions = [...list, session]
  persist()
  return session
}

export async function relayConfesMessage(sock, m) {
  if (m.isGroup || !m.sender || !m.text) return false
  const sender = String(m.sender).split(':')[0]
  const all = sessions()
  const found = all.find((s) => s.senderJid === sender || s.targetJid === sender)
  if (!found) return false

  if (found.expiresAt && found.expiresAt <= Date.now()) {
    getSettings().confesSessions = all.filter((s) => s.id !== found.id)
    persist()
    await m.reply('Sesi confess sudah berakhir setelah 60 menit. Balasan tidak diteruskan.')
    return true
  }

  const recipient = found.senderJid === sender ? found.targetJid : found.senderJid
  try {
    await sock.sendMessage(recipient, { text: String(m.text) })
    await m.react('↗️').catch(() => {})
  } catch (error) {
    await m.reply('Pesan gagal diteruskan. Sesi tetap aktif sampai batas waktunya.')
    console.error('[CONFES RELAY]', error?.message || error)
  }
  return true
}

export function closeConfesSession(jid) {
  const who = String(jid || '').split(':')[0]
  const list = sessions()
  const session = list.find((s) => s.senderJid === who || s.targetJid === who)
  if (!session) return false
  getSettings().confesSessions = list.filter((s) => s.id !== session.id)
  persist()
  return true
}
