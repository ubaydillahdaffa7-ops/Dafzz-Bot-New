// ═══════════════════════════════════════════════════════════
// DAFZZ BOT • Telegram adapter (grammY)
// Shared command registry with Telegram-native media delivery.
// ═══════════════════════════════════════════════════════════
import { Bot, InputFile, InlineKeyboard } from 'grammy'
import fs from 'node:fs'
import config from '../config.js'
import log from './logger.js'
import { registry } from './plugins.js'
import db, { getUser, getSettings, markDirty } from './database.js'
import { allMenuText, categoryIndexText, categoryText, activeCategories } from './menu.js'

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

function mediaSource(value) {
  if (value == null) return null
  if (Buffer.isBuffer(value)) return new InputFile(value)
  if (typeof value === 'string') {
    if (/^https?:\/\//i.test(value)) return value
    if (fs.existsSync(value)) return new InputFile(value)
    return value
  }
  if (value.url) return value.url
  if (value.buffer && Buffer.isBuffer(value.buffer)) return new InputFile(value.buffer, value.fileName)
  if (value.path && fs.existsSync(value.path)) return new InputFile(value.path)
  return value
}

function plainText(value) {
  return String(value ?? '').replace(/\u0000/g, '').slice(0, 4096)
}

async function sendTelegramPayload(bot, chatId, payload = {}) {
  if (typeof payload === 'string') return bot.api.sendMessage(chatId, plainText(payload))
  if (!payload || typeof payload !== 'object') return null
  const caption = payload.caption ? String(payload.caption).slice(0, 1024) : undefined
  const opts = {}
  if (payload.disable_notification !== undefined) opts.disable_notification = payload.disable_notification
  if (payload.protect_content !== undefined) opts.protect_content = payload.protect_content
  if (payload.reply_to_message_id) opts.reply_parameters = { message_id: payload.reply_to_message_id }

  const photo = payload.photo ?? payload.image
  if (photo) return bot.api.sendPhoto(chatId, mediaSource(photo), { ...opts, ...(caption ? { caption } : {}) })
  const video = payload.video
  if (video) return bot.api.sendVideo(chatId, mediaSource(video), { ...opts, ...(caption ? { caption } : {}), ...(payload.duration ? { duration: payload.duration } : {}) })
  const animation = payload.animation
  if (animation) return bot.api.sendAnimation(chatId, mediaSource(animation), { ...opts, ...(caption ? { caption } : {}) })
  const audio = payload.audio
  if (audio) return bot.api.sendAudio(chatId, mediaSource(audio), { ...opts, ...(caption ? { caption } : {}), ...(payload.title ? { title: payload.title } : {}) })
  const voice = payload.voice
  if (voice) return bot.api.sendVoice(chatId, mediaSource(voice), { ...opts, ...(caption ? { caption } : {}) })
  const document = payload.document
  if (document) return bot.api.sendDocument(chatId, mediaSource(document), { ...opts, ...(caption ? { caption } : {}), ...(payload.fileName ? { filename: payload.fileName } : {}) })
  if (payload.location) return bot.api.sendLocation(chatId, payload.location.latitude, payload.location.longitude, opts)
  if (payload.text !== undefined) return bot.api.sendMessage(chatId, plainText(payload.text), opts)
  if (payload.contact) return bot.api.sendContact(chatId, payload.contact.phone_number, payload.contact.first_name, opts)

  // Baileys AIRich/native-flow payloads are not executable in Telegram chats.
  // Preserve their readable body rather than silently dropping the response.
  const body = payload.interactiveMessage?.body?.text || payload.body?.text
  if (body) return bot.api.sendMessage(chatId, plainText(body), opts)
  throw new Error('Jenis media/interaksi ini belum punya padanan Telegram.')
}

const HTML_GAME_HUB = 'https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/gamehtml/'
const HTML_DASHBOARD = 'https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/menudash/'
async function sendHtmlHub(ctx, dashboard = false) {
  const url = dashboard ? HTML_DASHBOARD : HTML_GAME_HUB
  const keyboard = new InlineKeyboard()
  if (ctx.chat.type === 'private') keyboard.webApp(dashboard ? 'Buka Menu Dashboard' : 'Buka HTML Game Center', url)
  else keyboard.url(dashboard ? 'Buka Menu Dashboard' : 'Buka HTML Game Center', url)
  return ctx.reply(dashboard ? '◈ DAFZZ MENU DASHBOARD\\nBuka dashboard HTML melalui tombol berikut.' : '◈ DAFZZ HTML GAME CENTER\\nPilih game dari katalog. Game yang sudah di-host dapat langsung dimainkan; game lain membuka command Telegram.', { reply_markup: keyboard })
}

async function sendMenuText(ctx, value) {
  const text = String(value || '')
  if (!text) return
  if (text.length > 4096) throw new Error('Teks menu melebihi batas satu pesan Telegram (4096 karakter).')
  return ctx.reply(text)
}

async function findRichHtml(value, depth = 0, seen = new Set()) {
  if (!value || depth > 10 || typeof value !== 'object' || seen.has(value)) return null
  seen.add(value)
  if (value.__typename === 'GenAIaeacdsnwHtmlPrimitive' && typeof value.payload === 'string') return value.payload
  if (typeof value.payload === 'string' && /<html[\s>]|<!doctype html/i.test(value.payload)) return value.payload
  for (const child of Object.values(value)) {
    const found = await findRichHtml(child, depth + 1, seen)
    if (found) return found
  }
  return null
}

async function sendMenu(ctx, category = '') {
  const senderId = String(ctx.from?.id || '')
  const isOwner = senderId === ownerId
  const user = getUser(`tg:${senderId}`)
  const name = [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(' ') || user.name || 'Pengguna'
  const menuPhoto = config.thumbnail
  const header = [
    config.botName,
    `Versi DAFZZ • ${registry.list.length} command`,
    `Pengguna: ${name}`,
    `Akses: ${isOwner ? 'OWNER' : user.premium ? 'PREMIUM' : 'USER'}`,
    'Platform: Telegram'
  ].join('\n')
  let body = ''
  if (category) {
    const key = category.toLowerCase()
    const cat = config.menuCategories.find((item) => item.id === key || item.categories.includes(key))
    body = cat ? categoryText(cat) : key === 'all' ? allMenuText() : categoryIndexText()
  } else {
    body = categoryIndexText()
  }
  const caption = `${header}\n\nKetik /menu atau .menu untuk daftar kategori.\nContoh: .menu anime`
  const menuKeyboard = new InlineKeyboard()
  if (ctx.chat.type === 'private') {
    menuKeyboard.webApp('🎮 HTML Game Center', HTML_GAME_HUB).row().webApp('🧭 Menu Dashboard', HTML_DASHBOARD)
  } else {
    menuKeyboard.url('🎮 HTML Game Center', HTML_GAME_HUB).row().url('🧭 Menu Dashboard', HTML_DASHBOARD)
  }
  if (menuPhoto) {
    try {
      await ctx.replyWithPhoto(mediaSource(menuPhoto), { caption: caption.slice(0, 1024), reply_markup: menuKeyboard })
    } catch (error) {
      log.warn(`Telegram menu photo gagal: ${error.message}`)
      await ctx.reply(caption, { reply_markup: menuKeyboard })
    }
  } else {
    await ctx.reply(caption, { reply_markup: menuKeyboard })
  }
  if (body) await sendMenuText(ctx, body)
}

export async function startTelegramBot() {
  if (!token) {
    log.info('Telegram nonaktif: TELEGRAM_BOT_TOKEN belum diisi.')
    return
  }
  const bot = new Bot(token)
  bot.catch((err) => log.err('Telegram update', err.error || err))

  bot.command('start', async (ctx) => sendMenu(ctx))
  bot.command('menu', async (ctx) => sendMenu(ctx, ctx.match || ''))
  bot.command('help', async (ctx) => sendMenu(ctx))
  bot.on('message:text', async (ctx) => {
    const rawText = ctx.message.text || ''
    if (/^\/(?:start|menu|help)(?:@\w+)?(?:\s|$)/i.test(rawText)) return
    const slashMenu = rawText.match(/^\/menu(?:@\w+)?(?:\s+(.+))?$/i)
    if (slashMenu) return sendMenu(ctx, slashMenu[1] || '')
    const parsed = parse(rawText)
    if (!parsed) return
    const senderId = String(ctx.from?.id || '')
    const isOwner = senderId === ownerId
    const { cmd, command, prefix, text, args } = parsed
    const isGroup = ctx.chat.type !== 'private'
    const user = getUser(`tg:${senderId}`)
    user.name = [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(' ') || user.name
    user.lastSeen = Date.now()

    if (command === 'menu' || command === 'start' || command === 'help') return sendMenu(ctx, text)
    if (command === 'gamehtml') return sendHtmlHub(ctx, false)
    if (command === 'menudash') return sendHtmlHub(ctx, true)
    if (command === 'dafpark') {
      const keyboard = new InlineKeyboard().url('🐤 Buka DAF PARK', 'https://ubaydillahdaffa7-ops.github.io/Dafzz-Bot-New/dafpark/')
      return ctx.reply('◈ DAF PARK • Mainkan langsung melalui tombol berikut.', { reply_markup: keyboard })
    }
    if (getSettings().mode === 'self' && !isOwner) return
    if (cmd.owner && !isOwner) return ctx.reply('◉ Fitur ini khusus Owner.')
    if (cmd.group && !isGroup) return ctx.reply('◉ Fitur ini hanya bisa dipakai di grup.')
    if (cmd.private && isGroup) return ctx.reply('◉ Fitur ini hanya bisa dipakai di chat pribadi.')
    if (cmd.admin && !isOwner) return ctx.reply('◉ Fitur ini khusus Admin grup.')
    if (cmd.botAdmin) return ctx.reply('◉ Fitur ini belum didukung di Telegram.')

    const telegramKey = {
      id: String(ctx.message.message_id),
      remoteJid: String(ctx.chat.id),
      fromMe: false,
      participant: String(senderId)
    }
    // Legacy/VX plugins expect the same outer message envelope as Baileys.
    // Keep this synthetic envelope isolated to the Telegram adapter.
    const telegramContent = { conversation: rawText }
    const telegramRaw = {
      key: telegramKey,
      message: telegramContent,
      messageTimestamp: Number(ctx.message.date || Date.now() / 1000),
      pushName: user.name,
      participant: isGroup ? String(senderId) : undefined
    }
    const reply = (value, options = {}) => {
      if (Array.isArray(options)) options = { parse_mode: 'HTML' }
      return ctx.reply(String(value ?? ''), options && typeof options === 'object' ? options : {})
    }
    const m = {
      chat: String(ctx.chat.id),
      sender: `tg:${senderId}`,
      senderPN: `tg:${senderId}`,
      number: `tg:${senderId}`,
      text: rawText,
      isGroup,
      fromMe: false,
      pushName: user.name,
      timestamp: Number(ctx.message.date || Date.now() / 1000),
      type: 'conversation',
      content: telegramContent,
      message: telegramContent,
      raw: telegramRaw,
      key: telegramKey,
      reply,
      react: async (emoji) => bot.api.setMessageReaction(ctx.chat.id, ctx.message.message_id, [{ type: 'emoji', emoji: String(emoji || '👍') }])
    }
    const sock = {
      sendMessage: async (chat, payload = {}) => sendTelegramPayload(bot, String(chat || ctx.chat.id), payload),
      relayMessage: async (chat, message = {}) => {
        const target = String(chat || ctx.chat.id)
        const html = await findRichHtml(message)
        if (html) {
          const file = new InputFile(Buffer.from(html, 'utf8'), 'dafzz-rich.html')
          return bot.api.sendDocument(target, file, {
            caption: '◈ DAFZZ Rich HTML\nHTML dikirim sebagai file karena Telegram tidak menjalankan AIRich WhatsApp langsung di dalam chat. Buka file untuk melihat kontennya.'
          })
        }
        const body = message?.interactiveMessage?.body?.text || message?.extendedTextMessage?.text || ''
        if (body) return bot.api.sendMessage(target, plainText(body))
        const media = message?.interactiveMessage?.header?.imageMessage
        if (media?.url) return bot.api.sendPhoto(target, media.url)
        throw new Error('Format AIRich ini tidak berisi HTML yang dapat diekstrak untuk Telegram.')
      }
    }
    const commandCtx = {
      sock, m, args, text, command, prefix, cmd, config, db, registry,
      meta: null, participants: [], isOwner, isAdmin: isOwner, isBotAdmin: false,
      isGroup, user, reply,
      sendButtons: () => reply('Tombol interaktif WhatsApp tidak tersedia di Telegram. Gunakan perintah teks.')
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
