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

function jidKey(value) {
  return String(value || '').trim().split(':')[0]
}

function uniqueJids(values) {
  return [...new Set((Array.isArray(values) ? values : [values]).map(jidKey).filter(Boolean))]
}

function intersects(left, right) {
  const set = new Set(uniqueJids(left))
  return uniqueJids(right).some((jid) => set.has(jid))
}

export function createConfesSession({ senderJid, senderJids = [], targetJid, originChatJid, originChatJids = [], ownerExempt = false }) {
  const list = prune()
  const senderIds = uniqueJids([senderJid, ...senderJids])
  const targetIds = uniqueJids(targetJid)
  const originChats = uniqueJids([originChatJid, ...originChatJids])
  const sender = senderIds[0]
  const target = targetIds[0]
  if (!sender || !target || !originChats.length || intersects(senderIds, targetIds)) {
    throw new Error('Nomor atau chat asal sesi confess tidak valid.')
  }
  if (list.some((s) => {
    const oldSenders = s.senderJids || [s.senderJid]
    const oldTargets = s.targetJids || [s.targetJid]
    return intersects(oldSenders, senderIds) || intersects(oldTargets, senderIds) ||
      intersects(oldSenders, targetIds) || intersects(oldTargets, targetIds)
  })) {
    throw new Error('Salah satu nomor masih memiliki sesi confess aktif. Tunggu sesi selesai terlebih dahulu.')
  }

  const now = Date.now()
  const session = {
    id: `cf_${now}_${Math.random().toString(36).slice(2, 9)}`,
    senderJid: sender,
    senderJids: senderIds,
    targetJid: target,
    targetJids: targetIds,
    originChatJid: originChats[0],
    originChatJids: originChats,
    createdAt: now,
    expiresAt: ownerExempt ? 0 : now + SESSION_MS,
    ownerExempt: !!ownerExempt
  }
  getSettings().confesSessions = [...list, session]
  persist()
  return session
}

export async function relayConfesMessage(sock, m) {
  // Pesan fromMe juga bisa merupakan ketikan pengguna dari chat "pesan ke diri sendiri".
  // Pesan otomatis bot sudah disaring oleh sentIds di handler sebelum mencapai relay.
  if (!m.sender || !m.text) return false

  // Baileys dapat mengirim identitas LID pada sender/remoteJid dan PN
  // pada senderPN, participantAlt, atau remoteJidAlt. Cocokkan semuanya.
  const senderIds = uniqueJids([m.sender, m.senderPN, ...(m.senderIds || [])])
  const chatIds = uniqueJids([m.chat, m.key?.remoteJid, m.key?.remoteJidAlt])
  const all = sessions()
  const found = all.find((s) => {
    const initiators = s.senderJids || [s.senderJid]
    const targets = s.targetJids || [s.targetJid]
    const origins = s.originChatJids || [s.originChatJid]
    return (intersects(initiators, senderIds) && intersects(origins, chatIds)) ||
      (intersects(targets, senderIds) && intersects(targets, chatIds))
  })
  if (!found) return false

  if (found.expiresAt && found.expiresAt <= Date.now()) {
    getSettings().confesSessions = all.filter((s) => s.id !== found.id)
    persist()
    await m.reply('Sesi confess sudah berakhir setelah 60 menit. Balasan tidak diteruskan.')
    return true
  }

  const fromInitiator = intersects(found.senderJids || [found.senderJid], senderIds)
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
