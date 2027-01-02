// ═══════════════════════════════════════════════════════════
// DAFZZ BOT • Telegram adapter (grammY)
// Shared command registry; WhatsApp-only operations are guarded.
// ═══════════════════════════════════════════════════════════
import { Bot } from 'grammy'
import config from '../config.js'
import log from './logger.js'
import { registry } from './plugins.js'
import db, { getUser, getSettings, markDirty } from './database.js'

const token = String(config.credentials?.telegram?.botToken || '').trim()
const ownerId = String(config.credentials?.telegram?.ownerId || '9006993270').trim()

function parse(text) {
  const input = String(text || '').trim()
  const prefix = config.prefix.find((p) => input.startsWith(p))
  if (!prefix) return null
  const match = input.slice(prefix.length).match(/^(\S+)(?:\s+([\s\S]*))?$/)
  if (!match) return null
  const command = match[1].toLowerCase()
  const cmd = registry.commands.get(command)
  if (!cmd || cmd.customOnly) return null
  const rest = (match[2] || '').trim()
  return { cmd, command, prefix, text: rest, args: rest ? rest.split(/\s+/) : [] }
}

export async function startTelegramBot() {
  if (!token) {
    log.info('Telegram nonaktif: TELEGRAM_BOT_TOKEN belum diisi.')
    return
  }
  const bot = new Bot(token)
  bot.catch((err) => log.err('Telegram update', err.error || err))

  bot.command('start', async (ctx) => {
    await ctx.reply(
      `𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪\nTelegram DAFZZ aktif.\n\nKetik .menu untuk melihat perintah.\nOwner ID: ${ownerId}`
    )
  })

  bot.on('message:text', async (ctx) => {
    const rawText = ctx.message.text || ''
    const parsed = parse(rawText)
    if (!parsed) return
    const senderId = String(ctx.from?.id || '')
    const isOwner = senderId === ownerId
    const { cmd, command, prefix, text, args } = parsed
    const isGroup = ctx.chat.type !== 'private'
    const user = getUser(`tg:${senderId}`)
    user.name = [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(' ') || user.name
    user.lastSeen = Date.now()

    if (getSettings().mode === 'self' && !isOwner) return
    if (cmd.owner && !isOwner) return ctx.reply('◉ Fitur ini khusus Owner.')
    if (cmd.group && !isGroup) return ctx.reply('◉ Fitur ini hanya bisa dipakai di grup.')
    if (cmd.private && isGroup) return ctx.reply('◉ Fitur ini hanya bisa dipakai di chat pribadi.')
    if (cmd.admin && !isOwner) return ctx.reply('◉ Fitur ini khusus Admin grup.')
    if (cmd.botAdmin) return ctx.reply('◉ Fitur ini belum didukung di Telegram.')

    const reply = (value, options = {}) => ctx.reply(String(value ?? ''), options)
    const m = {
      chat: String(ctx.chat.id),
      sender: `tg:${senderId}`,
      number: `tg:${senderId}`,
      text: rawText,
      isGroup,
      fromMe: false,
      pushName: user.name,
      key: { id: String(ctx.message.message_id), remoteJid: String(ctx.chat.id) },
      reply
    }
    const sock = {
      sendMessage: async (chat, payload = {}) => {
        const target = String(chat || ctx.chat.id)
        if (typeof payload === 'string') return bot.api.sendMessage(target, payload)
        if (payload.text) return bot.api.sendMessage(target, String(payload.text), { ...payload, parse_mode: undefined })
        throw new Error('Metode media WhatsApp tidak tersedia pada adapter Telegram.')
      }
    }
    const commandCtx = {
      sock, m, args, text, command, prefix, cmd, config, db, registry,
      meta: null, participants: [], isOwner, isAdmin: isOwner, isBotAdmin: false,
      isGroup, user, reply,
      sendButtons: () => reply('Menu tombol WhatsApp belum tersedia di Telegram. Gunakan perintah teks.')
    }

    try {
      if (cmd.needsText && !text) {
        await reply(`◈ Cara pakai: ${prefix}${cmd.name} ${cmd.usage || '<teks>'}`)
        return
      }
      await cmd.run(commandCtx)
      user.commandCount = (user.commandCount || 0) + 1
      db.data.stats.commands = (db.data.stats.commands || 0) + 1
      markDirty()
    } catch (error) {
      log.err(`Telegram command ${command}`, error)
      await reply(`▲ Perintah gagal di Telegram: ${error?.message || 'error'}`)
    }
  })

  await bot.start({
    onStart: (info) => log.ok(`Telegram terhubung: @${info.username} • Owner ID ${ownerId}`)
  })
}
