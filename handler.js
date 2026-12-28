// ═══════════════════════════════════════════════════════════
// handler.js • pusat pemrosesan pesan masuk
// prefix • cooldown • permission • antilink • eksekusi plugin
// ═══════════════════════════════════════════════════════════
import config from './config.js'
import fs from 'fs'
import path from 'path'
import log from './lib/logger.js'
import { registry } from './lib/plugins.js'
import { sendButtons } from './lib/button.js'
import { getUser, getGroup, getSettings, markDirty } from './lib/database.js'
import { smsg, getGroupMeta, getAdminInfo, number, sentIds } from './lib/myfunc.js'
import db from './lib/database.js'
import { relayConfesMessage } from './lib/confes-relay.js'

const cooldowns = new Map() // num -> { last, warned }

// Mode only-admin per grup disimpan oleh plugin onlyadmingc.
let onlyAdminCache = null
let onlyAdminCacheAt = 0
let onlyAdminCacheTask = null
async function isGroupOnlyAdminEnabled(chat) {
  const now = Date.now()
  if (onlyAdminCache && now - onlyAdminCacheAt < 15000) return onlyAdminCache[chat] === 'on'
  if (!onlyAdminCacheTask) {
    onlyAdminCacheTask = (async () => {
      try {
        const file = path.join(config.legacy?.dir || process.cwd(), 'database', 'onlyadmin_gc.json')
        const raw = await fs.promises.readFile(file, 'utf8')
        onlyAdminCache = JSON.parse(raw)
      } catch {
        onlyAdminCache = {}
      } finally {
        onlyAdminCacheAt = Date.now()
        onlyAdminCacheTask = null
      }
    })()
  }
  await onlyAdminCacheTask
  return onlyAdminCache?.[chat] === 'on'
}
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of cooldowns) if (now - v.last > 60000) cooldowns.delete(k)
}, 60000).unref()

const IGNORED_TYPES = new Set([
  'protocolMessage',
  'senderKeyDistributionMessage',
  'messageContextInfo',
  'reactionMessage',
  'encReactionMessage',
  'pollUpdateMessage',
  'keepInChatMessage',
  'peerDataOperationRequestMessage'
])

const LINK_REGEX = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i

const CATEGORY_REACTIONS = {
  main: '📋', menu: '📋', ai: '🤖', game: '🎮', games: '🎮',
  downloader: '📥', download: '📥', maker: '🎨', sticker: '🏷️',
  tools: '🛠️', tool: '🛠️', group: '👥', owner: '👑',
  fun: '😂', search: '🔎', anime: '🌸', ephoto: '🖼️',
  image: '🖼️', canvas: '🖼️', convert: '🔄', cek: '🔍',
  stalker: '🕵️', random: '🎲', quotes: '💬', primbon: '🔮',
  premium: '💎', panel: '🖥️', vps: '🖥️', github: '🐙',
  update: '🔄', music: '🎵', channel: '📢', jpm: '📨',
  asupan: '🎬', audio: '🎧', berita: '📰', broadcast: '📢',
  custom: '🧩', info: 'ℹ️', islam: '🕌', linode: '🖥️',
  other: '🧰', profil: '👤', profile: '👤', rpg: '⚔️',
  store: '🛍️', wiki: '📚', image: '🖼️',
  vercel: '▲', vscode: '💻'
}

function commandReactionEmoji(cmd, command) {
  const category = String(cmd?.category || '').toLowerCase().replace(/\.js$/, '')
  if (CATEGORY_REACTIONS[category]) return CATEGORY_REACTIONS[category]
  const name = String(command || cmd?.name || '').toLowerCase()
  if (/^(menu|allmenu|help|list)/.test(name)) return '📋'
  if (/^(ai|gpt|chat|dinoai)/.test(name)) return '🤖'
  if (/(game|galaga|dino|zonic|xozo)/.test(name)) return '🎮'
  if (/(tiktok|instagram|youtube|play|download|dl)/.test(name)) return '📥'
  if (/(sticker|brat|logo|maker|animebrat)/.test(name)) return '🎨'
  if (/(group|gc|antilink|welcome|goodbye)/.test(name)) return '👥'
  if (/(owner|creator|self|public)/.test(name)) return '👑'
  return '⚙️'
}

async function reactToCommand(sock, m, emoji) {
  try {
    await sock.sendMessage(m.chat, { __dafzzHandlerReaction: true, react: { text: emoji, key: m.key } })
  } catch (e) {
    log.warn(`Gagal mengirim reaction command: ${e?.message || e}`)
  }
}

// ── Deteksi typo command (bukan command publik) ──────────────
const typoNotices = new Map()
const TYPO_NOTICE_TTL = 8000

function editDistance(a, b, limit = 3) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const curr = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost)
      if (curr[j] < rowMin) rowMin = curr[j]
    }
    if (rowMin > limit) return limit + 1
    prev = curr
  }
  return prev[b.length]
}

function suggestCommand(typed) {
  const input = String(typed || '').toLowerCase()
  if (input.length < 3 || input.length > 32) return null
  const unique = new Set()
  let best = null
  for (const cmd of registry.list) {
    if (!cmd?.name || cmd.hidden || cmd.customOnly) continue
    const names = [cmd.name, ...(cmd.alias || [])]
    for (const rawName of names) {
      const name = String(rawName || '').toLowerCase()
      if (!name || unique.has(name)) continue
      unique.add(name)
      if (name === input) return null
      const maxLen = Math.max(input.length, name.length)
      const limit = maxLen <= 5 ? 2 : maxLen <= 9 ? 3 : 4
      const distance = editDistance(input, name, limit)
      const similarity = 1 - distance / maxLen
      if (distance > limit || similarity < (maxLen <= 5 ? 0.55 : 0.62)) continue
      if (!best || similarity > best.similarity || (similarity === best.similarity && distance < best.distance)) {
        best = { cmd, name: cmd.name, similarity, distance }
      }
    }
  }
  return best
}

async function handleUnknownCommand(sock, m) {
  if (!m.text || m.fromMe && !m.sender) return false
  const source = m.text.trimStart()
  const prefix = config.prefix.find((p) => source.startsWith(p))
  if (!prefix) return false
  const match = source.slice(prefix.length).match(/^(\S+)(?:\s|$)/)
  if (!match) return false
  const typed = match[1].toLowerCase()
  if (registry.commands.has(typed)) return false
  const suggestion = suggestCommand(typed)
  if (!suggestion) return false

  const key = `${m.chat}:${m.sender}:${typed}`
  const now = Date.now()
  if (typoNotices.get(key) > now) return true
  typoNotices.set(key, now + TYPO_NOTICE_TTL)
  if (typoNotices.size > 300) {
    for (const [k, expires] of typoNotices) if (expires <= now) typoNotices.delete(k)
    while (typoNotices.size > 300) typoNotices.delete(typoNotices.keys().next().value)
  }

  void reactToCommand(sock, m, '❓')
  await m.reply(
    `⌜ COMMAND TIDAK DITEMUKAN ⌟
> ◦ Perintah : ${prefix}${typed}
> ◦ Mungkin maksud : ${prefix}${suggestion.name}

Periksa kembali penulisan perintah tersebut.`
  ).catch((e) => log.warn(`Gagal mengirim saran typo: ${e?.message || e}`))
  return true
}

// ── Parse command ───────────────────────────────────────────
function parseCommand(text, isOwner) {
  const t = text.replace(/^\s+/, '')
  if (!t) return null

  // Trigger tanpa prefix (>, =>, $) hanya untuk owner dan harus diikuti spasi
  if (isOwner) {
    for (const { prefix, cmd } of registry.custom) {
      if (t.startsWith(prefix) && /^\s/.test(t.slice(prefix.length))) {
        const rest = t.slice(prefix.length).trim()
        return { cmd, command: cmd.name, prefix, text: rest, args: rest.split(/\s+/).filter(Boolean) }
      }
    }
  }

  const prefix = config.prefix.find((p) => t.startsWith(p))
  if (!prefix) return null
  const match = t.slice(prefix.length).match(/^(\S+)(?:\s+([\s\S]*))?$/)
  if (!match) return null

  const command = match[1].toLowerCase()
  const cmd = registry.commands.get(command) || registry.matchers.find((x) => x.re.test(command))?.cmd
  if (!cmd || cmd.customOnly) return null

  const rest = (match[2] || '').trim()
  return { cmd, command, prefix, text: rest, args: rest.split(/\s+/).filter(Boolean) }
}

// ── Handler utama ───────────────────────────────────────────
export default async function handler(sock, raw) {
  if (!raw?.message || !raw.key?.remoteJid) return
  const chatJid = raw.key.remoteJid

  if (chatJid.endsWith('@newsletter')) return
  if (chatJid === 'status@broadcast') {
    if (config.autoReadStatus) await sock.readMessages([raw.key]).catch(() => {})
    return
  }
  if (sentIds.has(raw.key.id)) return // abaikan pesan yang dikirim bot sendiri

  // Mulai mengambil metadata grup sebelum serializer selesai.
  // Permintaan jaringan ini berjalan paralel dengan smsg (termasuk resolusi LID).
  const groupMetaTask = chatJid.endsWith('@g.us')
    ? getGroupMeta(sock, chatJid).catch(() => null)
    : null

  const m = await smsg(sock, raw)
  if (!m || IGNORED_TYPES.has(m.type)) return

  // ── Konteks grup & permission ─────────────────────────────
  let meta = null
  let isAdmin = false
  let isBotAdmin = false
  if (m.isGroup) {
    meta = await (groupMetaTask || getGroupMeta(sock, m.chat).catch(() => null))
    if (meta) ({ isAdmin, isBotAdmin } = getAdminInfo(meta, m))
  }

  const ownerNums = config.owner
  // Bot anakan (jadibot): pengguna jadibot BUKAN owner bot utama, meski pesan dikirim dari nomornya sendiri
  const isChild = !!sock.__isChild
  const isOwner = isChild ? m.senderIds.some((id) => ownerNums.includes(number(id))) : m.fromMe || m.senderIds.some((id) => ownerNums.includes(number(id)))
  // Owner memiliki akses setara role Admin untuk command bot; status Admin WhatsApp asli tetap tidak dipalsukan.
  const hasAdminAccess = isAdmin || isOwner

  const user = getUser(m.number)
  if (m.pushName) user.name = m.pushName
  user.lastSeen = Date.now()

  const parsed = m.text ? parseCommand(m.text, isOwner) : null

  // ── Log chat ke console ───────────────────────────────────
  log.chat({
    isGroup: m.isGroup,
    groupName: meta?.subject,
    name: m.pushName || user.name,
    num: m.number,
    type: m.type,
    text: m.text,
    command: !!parsed,
    fromMe: m.fromMe
  })

  if (user.banned && !isOwner) return

  // Mode self harus membatasi semua pesan non-owner, termasuk hook dan typo command.
  if (getSettings().mode === 'self' && !isOwner) return

  if (config.autoRead) sock.readMessages([m.key]).catch(() => {})

  // Pesan pribadi pada sesi confess diteruskan dua arah sebagai teks biasa.
  // Perintah .confes dan .confesstop tetap diproses sebagai command bot.
  if (!parsed || !['confes', 'confesstop'].includes(parsed.command)) {
    if (await relayConfesMessage(sock, m)) return
  }

  // Terapkan .onlyadmingc on ke semua command dan hook grup.
  if (m.isGroup && !hasAdminAccess && await isGroupOnlyAdminEnabled(m.chat)) {
    if (parsed) await m.reply('◈ *Akses bot dibatasi untuk admin grup.*')
    return
  }

  // ── Antilink ──────────────────────────────────────────────
  if (m.isGroup && !m.fromMe && !isAdmin && !isOwner && m.text && LINK_REGEX.test(m.text)) {
    if (getGroup(m.chat).antilink && isBotAdmin) {
      await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
      await sock
        .sendMessage(m.chat, {
          text: `⊘ *ᴀɴᴛɪʟɪɴᴋ*\n@${m.number} mengirim link grup${config.antilinkKick ? ' dan dikeluarkan.' : '. Pesan dihapus.'}`,
          mentions: [m.sender]
        })
        .catch(() => {})
      if (config.antilinkKick) await sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove').catch(() => {})
      return
    }
  }

  // ── Hook pesan non-command (jawaban game, dll. dari plugin legacy) ──
  if (registry.hooks.length && !m.fromMe && (getSettings().mode !== 'self' || isOwner)) {
    const hookCtx = { sock, m, isOwner, isAdmin: hasAdminAccess, isBotAdmin, meta, parsed, user }
    for (const hook of registry.hooks) {
      try {
        if (await hook(hookCtx)) return
      } catch (e) {
        log.err('hook legacy', e)
      }
    }
  }

  if (!parsed) {
    if (await handleUnknownCommand(sock, m)) return
    return
  }
  const { cmd, command, prefix, text, args } = parsed

  // ── Permission ────────────────────────────────────────────
  const deny = (txt) => m.reply(txt)
  if (cmd.owner && !isOwner) return deny(config.msg.owner)
  if (cmd.group && !m.isGroup) return deny(config.msg.group)
  if (cmd.private && m.isGroup) return deny(config.msg.private)
  if (cmd.admin && !hasAdminAccess) return deny(config.msg.admin)
  if (cmd.botAdmin && !isBotAdmin) return deny(config.msg.botAdmin)
  if (cmd.premium && !(isOwner || user.premium)) return deny(config.msg.premium)

  // ── Cooldown / anti-spam ──────────────────────────────────
  if (!isOwner && config.cooldown > 0) {
    const now = Date.now()
    const cd = cooldowns.get(m.number)
    if (cd && now - cd.last < config.cooldown * 1000) {
      if (!cd.warned) {
        cd.warned = true
        await m.reply(config.msg.cooldown(Math.ceil((config.cooldown * 1000 - (now - cd.last)) / 1000)))
      }
      return
    }
    cooldowns.set(m.number, { last: now, warned: false })
  }

  // ── Argumen wajib ─────────────────────────────────────────
  if (cmd.needsText && !text && !m.quoted?.text) {
    return m.reply(`◈ *Cara pakai:*\n\`${prefix}${cmd.name} ${cmd.usage || '<teks>'}\``)
  }

  // ── Eksekusi ──────────────────────────────────────────────
  const started = Date.now()
  if (config.autoTyping) sock.sendPresenceUpdate('composing', m.chat).catch(() => {})

  const ctx = {
    sock,
    m,
    args,
    text,
    command,
    prefix,
    cmd,
    config,
    db,
    registry,
    meta,
    participants: meta?.participants || [],
    isOwner,
    isAdmin: hasAdminAccess,
    isBotAdmin,
    isGroup: m.isGroup,
    user,
    reply: (t, o) => m.reply(t, o),
    sendButtons: (opts) => sendButtons(sock, m.chat, opts, m)
  }

  let commandSucceeded = false
  // Reaction hanya indikator visual; jangan menahan eksekusi command menunggu jaringan WhatsApp.
  void reactToCommand(sock, m, commandReactionEmoji(cmd, command))
  try {
    await cmd.run(ctx)
    commandSucceeded = true
    user.commandCount++
    db.data.stats.commands++
    markDirty()
    log.cmd(`${prefix}${command}`, Date.now() - started, true)
  } catch (e) {
    log.cmd(`${prefix}${command}`, Date.now() - started, false)
    log.err(`Error di command ${command}`, e)
    if (!e?.userNotified) await m.reply(`${config.msg.error}\n\n\`${String(e.message || e).slice(0, 300)}\``).catch(() => {})
  } finally {
    // Status akhir juga dikirim non-blocking agar command berikutnya tidak tertahan.
    void reactToCommand(sock, m, commandSucceeded ? '✅' : '⚠️')
    if (config.autoTyping) sock.sendPresenceUpdate('paused', m.chat).catch(() => {})
  }
}
