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

setInterval(() => prune(), 30 * 1000).unref()

export function createConfesSession({ senderJid, targetJid, originChatJid, ownerExempt = false }) {
  const list = prune()
  const sender = String(senderJid || '').split(':')[0]
  const target = String(targetJid || '').split(':')[0]
  const originChat = String(originChatJid || senderJid || '').split(':')[0]
  if (!sender || !target || !originChat || sender === target) {
    throw new Error('Nomor atau chat asal sesi confess tidak valid.')
  }
  if (list.some((s) =>
    s.senderJid === sender || s.targetJid === sender ||
    s.senderJid === target || s.targetJid === target
  )) {
    throw new Error('Salah satu nomor masih memiliki sesi confess aktif. Tunggu sesi selesai terlebih dahulu.')
  }

  const now = Date.now()
  const session = {
    id: `cf_${now}_${Math.random().toString(36).slice(2, 9)}`,
    senderJid: sender,
    targetJid: target,
    originChatJid: originChat,
    createdAt: now,
    expiresAt: ownerExempt ? 0 : now + SESSION_MS,
    ownerExempt: !!ownerExempt
  }
  getSettings().confesSessions = [...list, session]
  persist()
  return session
}

export async function relayConfesMessage(sock, m) {
  if (!m.sender || !m.text || m.fromMe) return false

  const sender = String(m.sender).split(':')[0]
  const chat = String(m.chat || m.key?.remoteJid || '').split(':')[0]
  const all = sessions()
  const found = all.find((s) =>
    (s.senderJid === sender && s.originChatJid === chat) ||
    (s.targetJid === sender && s.targetJid === chat)
  )
  if (!found) return false

  if (found.expiresAt && found.expiresAt <= Date.now()) {
    getSettings().confesSessions = all.filter((s) => s.id !== found.id)
    persist()
    await m.reply('Sesi confess sudah berakhir setelah 60 menit. Balasan tidak diteruskan.')
    return true
  }

  const fromInitiator = found.senderJid === sender
  const recipient = fromInitiator ? found.targetJid : found.originChatJid
  const outgoingText = fromInitiator
    ? String(m.text)
    : [
        '╭───「 💬 ʙᴀʟᴀsᴀɴ ᴄᴏɴғᴇss 」───╮',
        '│ ᴘᴇsᴀɴ ʙᴀʟᴀsᴀɴ:',
        '│',
        ...String(m.text).split('\n').map((line) => '│ ' + line),
        '╰────────────────────────╯'
      ].join('\n')

  try {
    await sock.sendMessage(recipient, { text: outgoingText })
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
