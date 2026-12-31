// ═══════════════════════════════════════════════════════════
// lib/legacy.js • bridge plugin V15.0.0 → DAFZZ BOT
//
// Menjalankan plugin V15 (folder ./legacy/plugins) di atas handler DINO.
// Tiga format plugin lama didukung:
// 1. handler(m, ctx) + handler.command / .tags / .help (ESM atau CJS)
// 2. { config: { name, alias, ... }, handler } (CJS)
// 3. handler.before / handler.all (hook pesan)
//
// Yang dilakukan bridge:
// • mengisi semua global.* yang dibutuhkan plugin dari config.js
// • membuat `conn`/`m`/`ctx` yang kompatibel (Reply, example, isCreator, dst.)
// • mengubah frame teks V15 (╭┈┈⬡「 ┃ ✧) menjadi style DAFZZ BOT
// • memasang pengecek jawaban game tebak-tebakan (lihat legacy-games.js)
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import Module, { createRequire } from 'module'
import { pathToFileURL } from 'url'
import { jidNormalizedUser, downloadMediaMessage } from '@whiskeysockets/baileys'
import config from '../config.js'
import log from './logger.js'
import db, { getSettings, markDirty } from './database.js'
import { registry, registerCommand } from './plugins.js'
import { restyle, restyleContent, head, styleScope, vxStyleContent } from './style.js'
import { deEmojiContent } from './icons.js'
import { createSticker } from './sticker.js'
import { number, sleep, getGroupMeta, getBuffer, fetchJson, tmpPath, trackSent } from './myfunc.js'
import { gameHook } from './legacy-games.js'
import { makeReply } from './reply.js'

const require = createRequire(import.meta.url)

export const legacyInfo = { loaded: 0, failed: [], skipped: [], categories: new Map() }
const BLOCKED_ADULT_FILES = new Set([
  'plugins/ai/ainsfw.js', 'plugins/anime/ehentai.js',
  'plugins/cek/cekkontol.js', 'plugins/cek/cekmemek.js', 'plugins/cek/ceksexy.js',
  'plugins/fun/cekkontol.js', 'plugins/fun/cekmemek.js',
  'plugins/nsfw/nsfw.js', 'plugins/nsfw/randomhentai.js',
  'plugins/primbon/primbon-kontol.js', 'plugins/primbon/primbon-memek.js',
  'plugins/random/random-fakexnxx.js', 'plugins/stalker/stalk-xnxx.js',
  'plugins/tools/ai-nsfwcheck.js'
])

// ═══ GLOBAL (pengganti settings.js V15) ═════════════════════
function bootGlobals() {
  const g = globalThis
  const c = config.credentials
  const owner = config.owner[0]

  let version = '15.0.0'
  try {
    version = JSON.parse(fs.readFileSync(path.join(config.root, 'package.json'), 'utf8')).version || version
  } catch {}

  Object.assign(g, {
    owner,
    owners: config.owner,
    ownerNumber: owner,
    namaOwner: config.ownerName,
    botname: config.botName,
    botname2: config.botName,
    packname: config.packname,
    author: config.author,
    versi: version,
    version,
    linkOwner: `https://wa.me/${owner}`,
    linkGrup: config.links.group || '',
    linkSaluran: config.links.channel || c.channel.linkSaluran,
    idSaluran: c.channel.idSaluran,
    namaSaluran: c.channel.namaSaluran,
    isCreator: (jid) => config.owner.includes(number(jid)),
    isPublic: () => getSettings().mode !== 'self',
    isPrem: (jid) => config.owner.includes(number(jid)) || !!db.data.users[number(jid)]?.premium,
    isRegistered: () => true,
    plugins: {},
    gameSessions: {}
  })

  // Semua nilai skalar dari credentials → global bernama sama seperti V15
  const flat = {
    ...c.misc,
    ...c.cloudflare,
    ...c.pterodactyl,
    premku: c.premku,
    profit: c.profit,
    image: c.image,
    AmPremApikey: c.keys.AmPremApikey,
    jakyKey: c.keys.jakyKey,
    tokengh: c.keys.tokengh,
    api: c.api,
    'bot-token': c.telegram.botToken,
    'owner-tele': c.telegram.ownerId,
    botToken: c.telegram.botToken,
    bot_token: c.telegram.botToken,
    ownerTele: c.telegram.ownerId,
    owner_tele: c.telegram.ownerId,
    telegramToken: c.telegram.botToken,
    telegramChatId: c.telegram.ownerId,
    teleMenuPhoto: c.telegram.menuPhoto,
    teleMenuAudio: c.telegram.menuAudio
  }
  Object.assign(g, flat)
  g.credentialsKeys = c.keys
  // Semua bentuk akses API key lama diarahkan ke satu sumber: config.js -> .env.
  // global.apiKeys dipakai plugin hasil port; global.APIKeys dipakai plugin yang
  // mengindeks berdasarkan nama provider maupun URL base API.
  g.APIkey = c.keys
  const legacyKeyAliases = {
    'api.lolhuman.xyz': 'lolhuman',
    'api.cuki.biz.id': 'cuki',
    'fgsi.dpdns.org': 'fgsi',
    'api-faa.my.id': 'faa',
    'api.kyzzz.xyz': 'kyzz',
    'api.azbry.com': 'azbry'
  }
  const resolveLegacyApiKey = (name) => {
    if (typeof name !== 'string') return ''
    const raw = name.trim()
    const host = raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].toLowerCase()
    const alias = legacyKeyAliases[host]
    const hostParts = host.split('.').filter(Boolean).filter((part) => !['api', 'www', 'com', 'net', 'org', 'id', 'xyz', 'web'].includes(part))
    const candidates = [...new Set([raw, alias, ...hostParts])]
    for (const key of candidates) {
      if (!key) continue
      const value = c.keys[key] || config.apiKeys?.[key]
      if (value) return value
    }
    return ''
  }
  const sharedApiKeys = new Proxy({}, {
    get: (_target, key) => typeof key === 'string' ? resolveLegacyApiKey(key) : undefined,
    has: (_target, key) => typeof key === 'string' && !!resolveLegacyApiKey(key)
  })
  g.apiKeys = sharedApiKeys
  g.APIKeys = sharedApiKeys

  // Alias API (nama variabel V15)
  const a = c.api
  Object.assign(g, {
    apidinomd: a.dinomd.url,
    apikeydinomd: a.dinomd.key,
    apialip: a.dinomd.url,
    apikeyalip: a.dinomd.key,
    clutchapi: a.dinomd.url,
    clutchapikey: a.dinomd.key,
    apiyonz: a.yonz.url,
    apikeyyonz: a.yonz.key,
    theresav: a.theresav.url,
    theresavapi: a.theresav.key,
    termai: a.xterm.url,
    apitermai: a.xterm.key,
    btc: a.btc.url,
    apibotcahx: a.btc.key,
    dongtubeapi: a.dongtube.url,
    apikeydongtube: a.dongtube.key,
    dinonicapi: a.dinonic.url,
    apikeydinonic: a.dinonic.key
  })

  // Pesan standar — style DAFZZ BOT
  const mess = (title, info, status) => `${head('◈', title)}\n\n▸ *Info* : ${info}\n▸ *Status* : ${status}`
  g.mess = {
    limit: mess('limit habis', 'Limit harianmu sudah habis.', '_Coba lagi besok atau hubungi owner._'),
    owner: config.msg.owner,
    verifikasi: mess('belum terdaftar', 'Kamu belum terdaftar di bot.', '_Hubungi owner jika butuh bantuan._'),
    admin: config.msg.admin,
    botAdmin: config.msg.botAdmin,
    group: config.msg.group,
    private: config.msg.private,
    prem: config.msg.premium,
    wait: config.msg.wait,
    error: config.msg.error,
    done: mess('selesai', 'Permintaan berhasil diproses.', '_Selamat menikmati hasilnya!_')
  }

  // Database kompatibel: user/group/settings dibagi dengan DINO (disimpan ke database/db.json)
  for (const k of ['users', 'groups', 'settings', 'stats']) db.data[k] ||= {}
  db.data.chats ||= {}
  // Gaya sc lain: global.db.data.users[jid] — rekaman dibuat otomatis, field angka yang belum ada terbaca 0
  if (!Object.getOwnPropertyDescriptor(db.data, 'data')) {
    const numKey = (k) => (typeof k === 'string' && /^\d{5,}(:\d+)?@/.test(k) ? k.split('@')[0].split(':')[0] : k)
    const recProxy = (rec) =>
      new Proxy(rec, {
        get(t, k, r) {
          if (typeof k !== 'string' || k in t || k in Object.prototype || k === 'toJSON' || k === 'then') return Reflect.get(t, k, r)
          return k === 'name' || k === 'job' ? '' : 0
        }
      })
    const bucket = (store, rpg) =>
      new Proxy(store, {
        get(t, k, r) {
          if (typeof k !== 'string' || k in Object.prototype) return Reflect.get(t, k, r)
          const key = numKey(k)
          if (!(key in t) && key === k && !/@/.test(k)) return Reflect.get(t, k, r)
          const rec = (t[key] ||= {})
          if (rpg) {
            rec.level ??= 1
            rec.health ??= 100
            rec.stamina ??= 100
            rec.limit ??= 20
            rec.money ??= 0
            rec.exp ??= 0
          }
          return recProxy(rec)
        },
        set(t, k, v) {
          t[numKey(k)] = v
          return true
        },
        has: (t, k) => numKey(k) in t,
        deleteProperty: (t, k) => delete t[numKey(k)]
      })
    const facade = new Proxy(db.data, {
      get(t, k, r) {
        if (k === 'users') return bucket(t.users, true)
        if (k === 'groups' || k === 'chats') return bucket(t[k], false)
        return Reflect.get(t, k, r)
      }
    })
    Object.defineProperty(db.data, 'data', { value: facade, enumerable: false, configurable: true, writable: true })
  }
  g.db = db.data
}

// ═══ LOADER PLUGIN ══════════════════════════════════════════
const ESM_SYNTAX = /^\s*(import\s+[\w{*'"]|export\s+(default|const|let|var|function|async|class|\{))/m

async function importPlugin(file) {
  const src = fs.readFileSync(file, 'utf8')
  if (ESM_SYNTAX.test(src)) {
    const mod = await import(pathToFileURL(file).href)
    return mod.default ?? mod
  }
  // CommonJS — dikompilasi manual karena folder plugin bertipe "module"
  const req = createRequire(file)
  const mod = { exports: {} }
  const fn = vm.compileFunction(
    src,
    ['exports', 'require', 'module', '__filename', '__dirname'],
    {
      filename: file,
      // Plugin CommonJS lama dapat memakai import() di dalam handler.
      // vm.compileFunction wajib diberi callback; tanpa ini Node melempar
      // ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING saat command dijalankan.
      importModuleDynamically: (specifier, referencingModule) => {
        if (specifier.startsWith('.') || specifier.startsWith('/')) {
          const parentFile = referencingModule?.identifier || file
          const parentUrl = String(parentFile).startsWith('file:') ? parentFile : pathToFileURL(parentFile).href
          return import(new URL(specifier, parentUrl).href)
        }
        return import(specifier)
      }
    }
  )
  fn.call(mod.exports, mod.exports, req, mod, file, path.dirname(file))
  return mod.exports
}

const arr = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v])

/** Ubah export plugin V15 → daftar "spesifikasi" seragam */
function toSpecs(exp, depth = 0) {
  if (!exp || depth > 2) return []
  if (Array.isArray(exp)) return exp.flatMap((e) => toSpecs(e, depth + 1))

  // Plugin sc lama (dinoMd): __vx.plugin / hook
  if (exp.__vxModule) return []
  if (exp.__vxHook) return [{ vxHook: exp, before: true, names: [] }]
  if (exp.__vx) {
    const mt = exp.meta || {}
    const names = arr(mt.command).map(String).filter(Boolean)
    if (!names.length || mt.enabled === false) return []
    return [{ vx: exp, fn: true, names, display: arr(mt.display).map(String), desc: mt.desc || mt.description || '', usage: mt.usage ? String(mt.usage).replace(/^\.\S+\s*/, '') : '', owner: !!(mt.owner || mt.isOwner || mt.rowner), premium: !!(mt.premium || mt.isPremium), group: !!(mt.group || mt.isGroup), private: !!(mt.private || mt.isPrivate), admin: !!(mt.admin || mt.isAdmin), botAdmin: !!(mt.botAdmin || mt.isBotAdmin) }]
  }

  // Format Patrick: { command:[..], execute(sock, m, ctx) }
  if (typeof exp === 'object' && typeof exp.execute === 'function' && exp.command) {
    const names = arr(exp.command).map(String).filter(Boolean)
    if (!names.length) return []
    const ex = exp
    return [{ fn: (m, ctx) => ex.execute(ctx.conn, m, ctx), names, desc: exp.description || exp.desc || '', usage: '', category: exp.category || '', owner: !!(exp.owner || exp.isOwner), premium: !!(exp.premium || exp.isPremium), group: !!(exp.group || exp.isGroup), private: !!(exp.private || exp.isPrivate), admin: !!(exp.admin || exp.isAdmin), botAdmin: !!(exp.botAdmin || exp.isBotAdmin) }]
  }

  // Format Reze: { name, alias|command, run({ sock, m, ... }) }
  if (typeof exp === 'object' && typeof exp.run === 'function' && (exp.name || exp.command)) {
    if (exp.hidden === true && exp.disabled) return []
    const names = [exp.name, ...arr(exp.alias), ...arr(exp.command)].filter((x) => typeof x === 'string' && x)
    if (!names.length) return []
    const ex = exp
    const mess = { owner: config.msg?.owner || 'Khusus owner.', group: config.msg?.group || 'Khusus grup.', admin: config.msg?.admin || 'Khusus admin.', private: 'Khusus chat pribadi.', wait: 'Tunggu sebentar...', error: 'Terjadi kesalahan.' }
    return [{ fn: (m, ctx) => ex.run({ sock: ctx.conn, conn: ctx.conn, m, msg: m.raw, from: m.chat, sender: m.sender, command: ctx.command, args: ctx.args, text: ctx.text, prefix: ctx.prefix, isOwner: ctx.isOwner, isAdmin: ctx.isAdmin, isBotAdmin: ctx.isBotAdmin, isGroup: ctx.isGroup, isPremium: ctx.isPremium, reply: (t, o) => m.reply(t, o), react: (e) => m.react(e), config, mess }), names, desc: exp.desc || exp.description || '', usage: exp.usage ? String(exp.usage) : '', category: exp.category || '', owner: !!exp.owner, premium: !!exp.premium, group: !!exp.group, private: !!exp.private, admin: !!exp.admin, botAdmin: !!exp.botAdmin }]
  }

  // Format { config, handler }
  if (typeof exp === 'object' && typeof exp.handler === 'function') {
    const c = exp.config || exp.pluginConfig || {}
    if (c.isEnabled === false) return []
    const names = [c.name, ...arr(c.alias), ...arr(c.command)].filter(Boolean)
    if (!names.length) return []
    return [
      {
        fn: exp.handler,
        before: exp.before,
        names,
        desc: c.description || c.desc || '',
        usage: c.usage ? String(c.usage).replace(/^\.\S+\s*/, '') : '',
        category: c.category || '',
        owner: !!(c.isOwner || c.owner),
        premium: !!(c.isPremium || c.premium),
        group: !!(c.isGroup || c.group),
        private: !!(c.isPrivate || c.private),
        admin: !!(c.isAdmin || c.admin),
        botAdmin: !!(c.isBotAdmin || c.botAdmin)
      }
    ]
  }

  // Format handler.command
  if (typeof exp === 'function') {
    if (exp.command === undefined && typeof exp.before !== 'function' && typeof exp.all !== 'function') return []
    const cmds = arr(exp.command)
    const regex = cmds.find((x) => x instanceof RegExp)
    const names = cmds.filter((x) => typeof x === 'string')
    return [
      {
        fn: exp.command === undefined ? null : exp,
        before: exp.before || exp.all,
        names: names.length ? names : regex ? [`re_${String(regex.source).replace(/\W+/g, '').slice(0, 20)}`] : [],
        match: regex,
        desc: arr(exp.help).join(', ') || exp.description || '',
        usage: '',
        category: arr(exp.tags)[0] || '',
        display: arr(exp.display).map(String),
        owner: !!(exp.owner || exp.rowner || exp.isOwner || exp.creator),
        premium: !!(exp.premium || exp.isPremium),
        group: !!(exp.group || exp.isGroup),
        private: !!(exp.private || exp.pconly || exp.isPrivate),
        admin: !!(exp.admin || exp.isAdmin),
        botAdmin: !!(exp.botAdmin || exp.isBotAdmin)
      }
    ]
  }

  // Modul ES yang membungkus: { default: fn }
  if (typeof exp === 'object' && exp.default) return toSpecs(exp.default, depth + 1)
  return []
}

// ═══ ADAPTER conn / m / ctx ═════════════════════════════════
function wrapConn(sock, title) {
  const style = config.legacy.autoStyle
  const send = (jid, content, options) =>
    sock.sendMessage(jid, style ? restyleContent(content, { title, wrap: config.legacy.wrapPlain }) : content, options)
  const q = (x) => x?.raw || x

  const extra = {
    sendMessage: send,
    sendText: (jid, text, quoted, opts = {}) => send(jid, { text, ...opts }, { quoted: q(quoted) }),
    decodeJid: (jid) => (jid ? jidNormalizedUser(jid) : jid),
    sendImageAsSticker: async (jid, buffer, quoted, meta = {}) =>
      sock.sendMessage(jid, { sticker: await createSticker(buffer, 'image', { packname: meta.packname || config.packname, author: meta.author || config.author }) }, { quoted: q(quoted) }),
    sendVideoAsSticker: async (jid, buffer, quoted, meta = {}) =>
      sock.sendMessage(jid, { sticker: await createSticker(buffer, 'video', { packname: meta.packname || config.packname, author: meta.author || config.author }) }, { quoted: q(quoted) })
  }
  return new Proxy(sock, {
    get(target, key) {
      if (key in extra) return extra[key]
      const v = target[key]
      return typeof v === 'function' ? v.bind(target) : v
    }
  })
}

function legacyM(conn, m, base) {
  const { args, text, command, prefix, isOwner, isAdmin, isBotAdmin } = base
  const lm = Object.create(m)
  const quoted = m.quoted
    ? Object.assign(Object.create(m.quoted), {
        mtype: m.quoted.type,
        msg: m.quoted.content?.[m.quoted.type],
        body: m.quoted.text,
        caption: m.quoted.text,
        chat: m.chat
      })
    : null
  return Object.assign(lm, {
    body: m.text, // seluruh teks pesan
    text, // argumen setelah command (konvensi V15)
    args,
    command,
    prefix,
    usedPrefix: prefix,
    quoted,
    mtype: m.type,
    msg: m.content?.[m.type],
    message: m.raw.message,
    senderPn: m.senderPN,
    messageTimestamp: m.timestamp,
    isOwner,
    isCreator: isOwner,
    isAdmin,
    isBotAdmin,
    isPremium: isOwner || !!db.data.users[m.number]?.premium,
    conn,
    sock: conn,
    reply: (t, o) => ((o = o && typeof o === 'object' && !Array.isArray(o) && !o.key ? o : {}), typeof t === 'string' && !Object.keys(o).length ? m.reply(t) : conn.sendMessage(m.chat, typeof t === 'string' ? { text: t, ...o } : t, { quoted: m.raw })),
    send: (payload, o = {}) => conn.sendMessage(m.chat, payload, { quoted: m.raw, ...o })
  })
}

const sock0 = (conn) => conn
function legacyCtx(conn, lm, base) {
  const { m, args, text, command, prefix, isOwner, isAdmin, isBotAdmin, isGroup, meta, participants, user } = base
  const Reply = makeReply(sock0(conn), m)
  const isPremium = lm.isPremium
  const getTarget = () => m.mentionedJid?.[0] || (m.quoted ? m.quoted.sender : null) || (text ? text.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null)
  const checkAdmin = async () => ({ isAdmin: !!(isAdmin || isOwner), isBotAdmin: !!isBotAdmin })
  return {
    getTarget,
    checkAdmin,
    conn,
    sock: conn,
    dinomd: conn,
    text,
    args,
    command,
    prefix,
    usedPrefix: prefix,
    isCmd: true,
    isOwner,
    isCreator: isOwner,
    isAdmin,
    isBotAdmin,
    isGroup,
    isPremium,
    isPrem: (jid) => (jid ? globalThis.isPrem(jid) : isPremium),
    isRegistered: () => true,
    groupMetadata: meta || {},
    participants: participants || [],
    jid: m.chat,
    sender: m.sender,
    botNumber: conn.user?.id ? jidNormalizedUser(conn.user.id) : '',
    qmsg: lm.quoted?.msg || lm.msg || {},
    mime: lm.quoted?.mimetype || m.mimetype || '',
    user,
    Reply,
    reply: Reply,
    example: (t) => `\n *Contoh penggunaan :*\n Ketik *${prefix + command}* ${t}\n`,
    addLimit: () => {},
    checkLimit: () => false, // false = limit tidak terlampaui
    sleep
  }
}

function bindGlobals(conn) {
  globalThis.socket = globalThis.mainSock = globalThis.conn = globalThis.dinomd = conn
}

function makeRun(spec) {
  if (spec.vx) return vxRunner(spec)
  return async (base) => {
    const conn = wrapConn(vxConn(vxExtendSock(base.sock)), base.command)
    bindGlobals(conn)
    const lm = legacyM(conn, base.m, base)
    const ctx = legacyCtx(conn, lm, base)
    await styleScope.run(true, () => spec.fn.call(conn, lm, ctx))
  }
}

function makeHook(spec) {
  if (spec.vxHook) return vxHook(spec.vxHook)
  return async ({ sock, m, isOwner, isAdmin, isBotAdmin, meta, parsed, user }) => {
    const base = {
      sock,
      m,
      isOwner,
      isAdmin,
      isBotAdmin,
      meta,
      participants: meta?.participants || [],
      isGroup: m.isGroup,
      user,
      text: parsed?.text ?? m.text,
      args: parsed?.args ?? m.text.split(/\s+/).filter(Boolean),
      command: parsed?.command || '',
      prefix: parsed?.prefix || config.prefix[0]
    }
    const conn = wrapConn(sock, base.command)
    bindGlobals(conn)
    const lm = legacyM(conn, m, base)
    return !!(await spec.before.call(conn, lm, legacyCtx(conn, lm, base)))
  }
}


// ═══════════════════════════════════════════════════════════
// KOMPAT DAFZZ BOT • menjalankan plugin sc lama (engine e1–e8) apa adanya
//
// Plugin sc lama dibungkus `__vx.plugin(rel, meta, thunk)`. Di sini:
//  • require('../../lib/adapter/eN.js'), config.js, owners.js, dst. dialihkan ke shim
//    (tanpa file baru — pengalihan dipasang di Module._load untuk folder legacy)
//  • objek m / sock / conn / db dibuat kompatibel dengan gaya DAFZZ BOT & DAFZZ BOT
//  • teks keluaran tetap lewat sendMessage DAFZZ BOT (emoji → ikon, tag [xxx] → simbol)
// ═══════════════════════════════════════════════════════════
const VX = { reg: new Map(), redirect: new Map(), hooks: [], loaded: new Set() }
const jid2num = (j) => String(j || '').split('@')[0].split(':')[0]
const vxPrefixes = ['.', '!', '#', '/', '$']

// ── penyimpanan JSON kecil (pengganti lib/store & jstore sc lama) ──
const vxStores = new Map()
function vxStore(name, defaults = {}) {
  if (vxStores.has(name)) return vxStores.get(name)
  const file = path.join(config.legacy.dir, 'database', 'vx', `${String(name).replace(/[^A-Za-z0-9._-]+/g, '_')}.json`)
  const data = JSON.parse(JSON.stringify(defaults))
  try {
    Object.assign(data, JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch {}
  let timer = null
  const flush = () => {
    clearTimeout(timer)
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, JSON.stringify(data))
    } catch {}
  }
  const st = {
    get data() {
      return data
    },
    save() {
      clearTimeout(timer)
      timer = setTimeout(flush, 1500)
      timer.unref?.()
    },
    flush
  }
  vxStores.set(name, st)
  return st
}

// ── database kompatibel: VX.raw.users[jid] (gaya DAFZZ BOT) & db.users[nomor] (gaya V15) ──
const USER_DEFAULTS = () => ({
  exp: 0, limit: 999999, money: 0, bank: 0, level: 0, role: 'Newbie', health: 100, stamina: 100, warn: 0, banned: false,
  registered: true, afk: -1, afkReason: '', lastclaim: 0, lastdaily: 0, premiumTime: 0, regTime: -1, name: '', age: -1
})
function vxUserObj(key) {
  const id = jid2num(key)
  const users = VX.raw.users
  const u = (users[id] ||= {})
  for (const [k, v] of Object.entries(USER_DEFAULTS())) if (u[k] === undefined) u[k] = v
  return u
}
let vxDataView = null
function vxDb() {
  if (vxDataView) return vxDataView
  const real = VX.raw
  const usersView = new Proxy(real.users, {
    get: (t, k) => (typeof k === 'string' && !k.startsWith('__') && k !== 'toJSON' && k !== 'constructor' ? vxUserObj(k) : t[k]),
    set: (t, k, v) => ((t[jid2num(k)] = v), true),
    has: () => true,
    deleteProperty: (t, k) => delete t[jid2num(k)],
    ownKeys: (t) => Reflect.ownKeys(t),
    getOwnPropertyDescriptor: (t, k) => Reflect.getOwnPropertyDescriptor(t, k)
  })
  const chats = (real.chats ||= {})
  const chatsView = new Proxy(chats, {
    get: (t, k) => (typeof k === 'string' && k.includes('@') ? (t[k] ||= { isBanned: false, welcome: true, sWelcome: '', sBye: '', antiLink: false }) : t[k]),
    has: () => true
  })
  vxDataView = new Proxy(real, {
    get(t, k) {
      if (k === 'data') return vxDataView
      if (k === 'users') return usersView
      if (k === 'chats') return chatsView
      if (k === 'write' || k === 'read' || k === 'save') return async () => markDirty()
      return t[k]
    },
    set: (t, k, v) => ((v !== usersView && v !== chatsView && v !== vxDataView && (t[k] = v)), true)
  })
  return vxDataView
}

// ── shim modul sc lama ──
const vxOwners = () => [...new Set(config.owner.map(jid2num))]
const vxIsPremium = (jid) => !!jid && (vxOwners().includes(jid2num(jid)) || !!VX.raw.users[jid2num(jid)]?.premium)
function vxShims() {
  const botCfg = {
    botName: config.botName,
    ownerName: config.ownerName,
    ownerNumber: config.owner[0],
    ownerNumbers: config.owner,
    prefix: config.prefix[0],
    sessionDir: 'session',
    stickerPack: config.packname,
    stickerAuthor: config.author,
    menuMedia: config.menu?.video || '',
    menuAudio: config.menu?.audio || '',
    footer: config.footer,
    richMode: false,
    richHints: false,
    newsletter: { jid: (config.channel?.id||''), name: (config.channel?.name||'') },
    downloader: {},
    antilink: { maxWarn: 3 },
    warnLimit: 3,
    ai: {},
    weather: { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 },
    call: {},
    links: { wa: `wa.me/${config.owner[0]}`, tg: config.links?.telegram || '', ig: config.links?.instagram || '', channel: config.channel.link, group: config.links?.group || '' },
    mess: {
      error: { fitur: 'Terjadi kesalahan pada fitur ini. Coba lagi nanti.' },
      only: { group: config.msg.group, owner: config.msg.owner, admin: config.msg.admin, badmin: config.msg.botAdmin }
    }
  }
  const owners = {
    all: vxOwners,
    isOwner: (jid) => vxOwners().includes(jid2num(jid)),
    isOwnerMsg: () => false,
    add: () => false,
    remove: () => false
  }
  const ownerMod = {
    isPremium: vxIsPremium,
    addPrem: (jid) => ((VX.raw.users[jid2num(jid)] ||= {}).premium = true),
    delPrem: (jid) => !!VX.raw.users[jid2num(jid)] && ((VX.raw.users[jid2num(jid)].premium = false), true),
    listPrem: () => Object.keys(VX.raw.users).filter((k) => VX.raw.users[k]?.premium),
    isBypass: () => false,
    setBypass: () => false,
    listBypass: () => []
  }
  const guard = {
    isBanned: (jid) => !!VX.raw.users[jid2num(jid)]?.banned,
    ban: (jid) => ((vxUserObj(jid).banned = true), true),
    unban: (jid) => ((vxUserObj(jid).banned = false), true),
    banList: () => Object.keys(VX.raw.users).filter((k) => VX.raw.users[k]?.banned),
    isMutedFor: () => false
  }
  const registry = {
    all: () => registry.list().map((p) => ({ config: { name: p.name, alias: p.alias, category: p.category, description: p.desc || '', usage: p.usage || '', isOwner: !!p.owner, isPremium: !!p.premium, isGroup: !!p.group, isPrivate: !!p.private, isAdmin: !!p.admin, isBotAdmin: !!p.botAdmin, isEnabled: true }, handler: p.run })),
    list: () => globalThis.__dinoRegistry?.list || [],
    count: () => (globalThis.__dinoRegistry?.list || []).length,
    byCategory: () => {
      const out = {}
      for (const p of globalThis.__dinoRegistry?.list || []) (out[p.category] ||= []).push(p.name)
      return out
    },
    commandNames: () => [...(globalThis.__dinoRegistry?.commands?.keys() || [])]
  }
  const same = (mod) => () => mod
  const R = VX.redirect
  R.set('config', same(botCfg))
  R.set('settings', same({}))
  R.set('lib/owners', same(owners))
  R.set('lib/guard', same(guard))
  R.set('lib/adapter/owner', same(ownerMod))
  R.set('lib/adapter/registry', same(registry))
  R.set('lib/limit', same({ lack: () => null, spend: () => {}, get: () => 999999 }))
  for (const [pack, rank] of [['e1', 5], ['e2', 3], ['e3', 1], ['e4', 6], ['e5', 2], ['e6', 7], ['e7', 4], ['e8', 10]]) {
    const ad = vxAdapter(pack, rank)
    R.set(`lib/adapter/${pack}`, same(ad))
  }
}

function installRedirect() {
  VX.raw = db.data
  if (Module._vxPatched) return
  Module._vxPatched = true
  vxShims()
  const orig = Module._load
  const root = path.resolve(config.legacy.dir) + path.sep
  Module._load = function (request, parent) {
    if (typeof request === 'string' && request[0] === '.' && parent?.filename?.startsWith(root)) {
      const abs = path.resolve(path.dirname(parent.filename), request)
      if (abs.startsWith(root)) {
        const rel = abs.slice(root.length).replace(/\\/g, '/').replace(/\.(c?js|json)$/, '').replace(/\/index$/, '')
        const f = VX.redirect.get(rel)
        if (f) return f()
      }
    }
    return orig.apply(this, arguments)
  }
}

// ── adapter plugin: hanya mencatat; eksekusi dilakukan runner di bawah ──
function vxAdapter(pack, rank) {
  return {
    plugin: (rel, meta = {}, thunk) => {
      if (typeof thunk === 'function') VX.reg.set(`${pack}:${rel}`, { thunk, p: null })
      return { __vx: true, pack, rank, rel, meta }
    },
    hook: (items) => ({ __vxHook: true, pack, items }),
    module: (rel, thunk) => {
      if (typeof thunk === 'function') VX.reg.set(`${pack}:${rel}`, { thunk, p: null })
      return { __vxModule: true }
    },
    extend: (sock) => vxExtendSock(sock),
    buildM: () => ({}),
    load: (rel) => vxLoad(pack, rel)
  }
}
function vxLoad(pack, rel) {
  const e = VX.reg.get(`${pack}:${rel}`)
  if (!e) return Promise.reject(new Error(`modul fitur "${rel}" tidak terdaftar`))
  if (!e.p) e.p = Promise.resolve().then(() => e.thunk()).catch((err) => ((e.p = null), Promise.reject(err)))
  return e.p
}

// import() gaya sc lama untuk e6
async function vxImp(spec) {
  const req = createRequire(path.join(config.legacy.dir, 'plugins', 'x.js'))
  const mod = req(spec)
  if (mod && (typeof mod === 'object' || typeof mod === 'function') && !('default' in mod)) {
    return typeof mod === 'function' ? Object.assign(mod, { default: mod }) : Object.assign(Object.create(null), mod, { default: mod })
  }
  return mod
}

// ── sock tambahan (gaya DAFZZ BOT) ──
const nameCache = new Map()
function vxExtendSock(sock) {
  if (sock.__vx) return sock
  const def = (k, v) => {
    if (sock[k] === undefined) Object.defineProperty(sock, k, { value: v, writable: true, configurable: true, enumerable: false })
  }
  Object.defineProperty(sock, '__vx', { value: true, enumerable: false })
  const mimeLib = (() => {
    try {
      return createRequire(import.meta.url)('mime-types')
    } catch {
      return { lookup: () => false }
    }
  })()
  def('delay', sleep)
  def('sendText', (jid, text, quoted, options = {}) => sock.sendMessage(jid, { text, ...options }, { quoted: quoted?.raw || quoted }))
  def('sendCodeBlock', (jid, code, quoted) => sock.sendMessage(jid, { text: '```' + String(code) + '```' }, quoted ? { quoted: quoted?.raw || quoted } : undefined))
  def('getName', async (jid) => {
    jid = jidNormalizedUser(jid || '')
    if (jid.endsWith('@g.us')) {
      const m = await getGroupMeta(sock, jid).catch(() => null)
      return m?.subject || jid
    }
    return nameCache.get(jid) || VX.raw.users[jid2num(jid)]?.name || jid2num(jid)
  })
  def('sendMedia', async (jid, source, caption = '', quoted, options = {}) => {
    if (source && typeof source === 'object' && (source.image || source.video || source.audio || source.document)) return sock.sendMessage(jid, source, options)
    let data = source
    let mimetype = options.mimetype || 'application/octet-stream'
    let fileName = options.fileName || 'file'
    if (Buffer.isBuffer(source) || source instanceof Uint8Array) data = Buffer.from(source)
    else if (typeof source === 'string' && /^https?:\/\//.test(source)) data = { url: source }
    else if (typeof source === 'string' && fs.existsSync(source)) {
      mimetype = mimeLib.lookup(source) || mimetype
      fileName = path.basename(source)
      data = fs.readFileSync(source)
    } else if (source && typeof source.url === 'string') data = { url: source.url }
    else throw new Error('Source harus berupa Buffer, URL, path file, { url } atau payload media')
    const type = options.type || options.mediaType
    const cap = caption != null ? { caption } : {}
    const { type: _t, mediaType: _m, ...opt } = options
    let payload
    if (type === 'image') payload = { image: data, ...cap, ...opt }
    else if (type === 'video') payload = { video: data, ...cap, ...opt }
    else if (type === 'audio') payload = { audio: data, mimetype: mimetype !== 'application/octet-stream' ? mimetype : 'audio/mpeg', ptt: !!options.ptt, ...opt }
    else payload = { document: data, mimetype, fileName, ...cap, ...opt }
    return sock.sendMessage(jid, payload, { quoted: quoted?.raw || quoted })
  })
  def('sendButton', async (jid, media, caption, quoted, opts = {}) => {
    const type = opts.type || 'image'
    const buttons = (opts.buttons || []).map((b, i) => {
      let p = {}
      try {
        p = JSON.parse(b.buttonParamsJson || '{}')
      } catch {}
      return { id: p.id || p.url || String(i + 1), text: p.display_text || p.title || b.displayText || `Opsi ${i + 1}`, url: p.url }
    })
    const lines = buttons.map((b, i) => `${i + 1}. ${b.text}${b.url ? ` : ${b.url}` : ''}`)
    const body = [String(caption || ''), lines.join('\n'), opts.footer || ''].filter(Boolean).join('\n\n')
    const payload = media ? (typeof media === 'string' && !/^https?:/.test(media) && !fs.existsSync(media) ? { text: body } : { [type]: Buffer.isBuffer(media) ? media : typeof media === 'string' ? { url: media } : media, caption: body }) : { text: body }
    return sock.sendMessage(jid, payload, { quoted: quoted?.raw || quoted })
  })
  def('sendStickerPack', async (jid, items, quoted, opts = {}) => {
    let sent = 0
    for (const it of items || []) {
      try {
        const buf = Buffer.isBuffer(it) ? it : (await getBuffer(it))
        await sock.sendImageAsSticker(jid, buf, quoted, { packname: opts.packname || opts.name, author: opts.author || opts.publisher })
        sent++
        await sleep(600)
      } catch {}
    }
    if (!sent) throw new Error('Tidak ada stiker yang berhasil dikirim')
    return sent
  })
  def('sendPreview', (jid, c = {}, o = {}) =>
    sock.sendMessage(jid, { text: c.caption || c.text || c.url || '', contextInfo: { externalAdReply: { title: c.title || '', body: c.description || c.body || '', sourceUrl: c.url || '', mediaType: 1, renderLargerThumbnail: c.previewType !== 0 } } }, { quoted: o.quoted?.raw || o.quoted }).catch(() => {}))
  def('sendThumb', (jid, text, thumb, quoted, opts = {}) =>
    sock.sendMessage(jid, { text: String(text ?? ''), contextInfo: { externalAdReply: { title: opts.title || config.botName, body: opts.body || '', sourceUrl: opts.url || config.channel.link, mediaType: 1, renderLargerThumbnail: !!opts.large, ...(typeof thumb === 'string' && /^https?:/.test(thumb) ? { thumbnailUrl: thumb } : Buffer.isBuffer(thumb) ? { thumbnail: thumb } : {}) } } }, { quoted: quoted?.raw || quoted }))
  const tbl = (title, header, rows) => {
    const all = [header, ...rows].filter((r) => Array.isArray(r) && r.length)
    const w = []
    for (const r of all) r.forEach((c, i) => (w[i] = Math.max(w[i] || 0, [...String(c ?? '')].length)))
    const line = (r) => '| ' + r.map((c, i) => String(c ?? '').padEnd(w[i])).join(' | ') + ' |'
    const sep = '|' + w.map((n) => '-'.repeat(n + 2)).join('|') + '|'
    return (title ? `*${title}*\n\n` : '') + '```\n' + [line(header || []), sep, ...rows.map(line)].join('\n') + '\n```'
  }
  def('sendTable', (jid, title, header, rows, quoted, o = {}) => sock.sendMessage(jid, { text: [o.headerText, tbl(title, header, rows || []), o.footer].filter(Boolean).join('\n\n') }, { quoted: quoted?.raw || quoted }))
  def('sendTablehsn2', sock.sendTable)
  def('sendTablehsn', (jid, title, rows = [], quoted, o = {}) => sock.sendMessage(jid, { text: [o.header, tbl(title, rows[0] || [], rows.slice(1)), o.footer].filter(Boolean).join('\n\n') }, { quoted: quoted?.raw || quoted }))
  def('sendCodehsn', (jid, code, lang, quoted, o = {}) => sock.sendMessage(jid, { text: [o.header, '```' + String(code) + '```', o.footer].filter(Boolean).join('\n\n') }, { quoted: quoted?.raw || quoted }))
  def('sendAlbumMessage', async (jid, medias = [], opts = {}) => {
    let last
    for (const it of medias) {
      last = await sock.sendMessage(jid, it, { quoted: opts.quoted?.raw || opts.quoted })
      await sleep(opts.delay || 500)
    }
    return last
  })
  def('sendPoll', (jid, c = {}, o = {}) => sock.sendMessage(jid, { poll: { name: c.name || c.text || 'Poll', values: (c.values || c.options || []).map((v) => (typeof v === 'string' ? v : v.title || v.name || String(v))), selectableCount: c.selectableCount || 1 } }, { quoted: o.quoted?.raw || o.quoted }))
  def('saveMessageToStore', () => {})
  def('getCachedGroupMetadata', (jid) => getGroupMeta(sock, jid))
  def('normJid', (j) => jid2num(j))
  def('findUserId', async (jid) => ({ jid: `${jid2num(jid)}@s.whatsapp.net`, phoneNumber: `${jid2num(jid)}@s.whatsapp.net` }))
  def('downloadM', async (m) => (m?.download ? m.download() : downloadMediaMessage(m, 'buffer', {})))
  def('downloadMediaMessage', async (q) => (q?.download ? q.download() : downloadMediaMessage(q, 'buffer', {})))
  return sock
}

// ── conn (gaya DAFZZ BOT / DAFZZ BOT): turunan sock + reply/sendFile/getFile ──
const vxConns = new WeakMap()
function vxConn(sock) {
  if (vxConns.has(sock)) return vxConns.get(sock)
  const conn = Object.create(sock)
  const def = (name, fn) => Object.defineProperty(conn, name, { value: fn, writable: true, configurable: true, enumerable: false })
  const q = (x) => (x?.raw || (x?.key ? x : undefined))
  def('decodeJid', (jid) => (typeof jid === 'string' ? jid.replace(/:\d+@/, '@') : jid))
  def('getJid', conn.decodeJid)
  def('parseMention', (text = '') => [...String(text).matchAll(/@([0-9]{5,16}|0)/g)].map((v) => v[1] + '@s.whatsapp.net'))
  def('reply', (jid, text = '', quoted, options = {}) => {
    if (Buffer.isBuffer(text)) return conn.sendFile(jid, text, 'file', '', quoted, false, options)
    return sock.sendMessage(jid, { text: typeof text === 'string' ? text : String(text), ...options, mentions: options.mentions || conn.parseMention(String(text)) }, { quoted: q(quoted) })
  })
  def('getFile', async (src, saveToFile) => {
    let data
    if (Buffer.isBuffer(src)) data = src
    else if (/^data:.*?\/.*?;base64,/i.test(String(src))) data = Buffer.from(String(src).split(',')[1], 'base64')
    else if (/^https?:\/\//i.test(String(src))) data = await getBuffer(String(src), { timeout: 120000 })
    else if (fs.existsSync(String(src))) data = fs.readFileSync(String(src))
    else data = Buffer.alloc(0)
    let ft = { mime: 'application/octet-stream', ext: 'bin' }
    try {
      const { fileTypeFromBuffer } = await import('file-type')
      ft = (await fileTypeFromBuffer(data)) || ft
    } catch {}
    let filename
    if (saveToFile) {
      filename = tmpPath(ft.ext)
      await fs.promises.writeFile(filename, data)
    }
    return { res: { status: 200 }, filename, ...ft, data, delete: () => filename && fs.promises.unlink(filename).catch(() => {}) }
  })
  def('sendFile', async (jid, src, filename = '', caption = '', quoted, ptt = false, options = {}) => {
    const { data, mime, ext } = await conn.getFile(src)
    if (!data?.length) throw new Error('File kosong / tidak bisa diunduh.')
    options = { ...options }
    const asDoc = options.asDocument
    const asSticker = options.asSticker
    for (const k of ['asDocument', 'asSticker', 'asImage', 'asVideo', 'asLocation']) delete options[k]
    let content
    if (/webp/.test(mime) || (/image/.test(mime) && asSticker)) content = { sticker: data }
    else if (/image/.test(mime)) content = { image: data, caption }
    else if (/video/.test(mime)) content = { video: data, caption }
    else if (/audio/.test(mime) || ptt) content = { audio: data, mimetype: options.mimetype || (ptt ? 'audio/ogg; codecs=opus' : mime.startsWith('audio') ? mime : 'audio/mpeg'), ptt: !!ptt }
    else content = { document: data, mimetype: options.mimetype || mime, fileName: filename || `file.${ext}`, caption }
    if (asDoc) content = { document: data, mimetype: options.mimetype || mime, fileName: filename || `file.${ext}`, caption }
    return sock.sendMessage(jid, { ...options, ...content }, { quoted: q(quoted) })
  })
  def('sendSticker', async (jid, src, quoted, options = {}) => sock.sendImageAsSticker(jid, (await conn.getFile(src)).data, quoted, options))
  def('sendMedia', (jid, src, quoted, options = {}) => conn.sendFile(jid, src, '', options.caption || '', quoted, false, options))
  def('downloadM', async (m) => (m?.download ? m.download() : downloadMediaMessage(m, 'buffer', {})))
  def('sendContact', (jid, name, number, quoted) =>
    sock.sendMessage(jid, { contacts: { displayName: name, contacts: [{ vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL;type=CELL;waid=${number}:+${number}\nEND:VCARD` }] } }, { quoted: q(quoted) }))
  def('serializeM', (m) => m)
  def('pushMessage', () => {})
  def('chats', {})
  def('game', {}); def('input', {}); def('alias', {}); def('autoshalat', {})
  def('logger', { warn() {}, error() {}, info() {} })
  def('resize', async (buf, w = 200, h = 200) => {
    const data = Buffer.isBuffer(buf) ? buf : (await conn.getFile(buf)).data
    try {
      const sharp = (await import('sharp')).default
      return await sharp(data).resize(w, h, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer()
    } catch {
      return data
    }
  })
  def('sendAlbum', async (jid, items = [], options = {}) => {
    let last
    for (const it of items) {
      last = await sock.sendMessage(jid, it && (it.image || it.video) ? it : { image: it }, { quoted: q(options.quoted) })
      await sleep(Number(options.delay) || 300)
    }
    return last
  })
  vxConns.set(sock, conn)
  return conn
}

// ── objek m gaya sc lama ──
const MEDIA_RE = /^(image|video|audio|sticker|document)Message$/
function vxBuildM(sock, conn, base) {
  const { m: dm, args, text, command, prefix, isOwner, isAdmin, isBotAdmin, isGroup } = base
  const raw = dm.raw
  const chat = dm.chat
  const m = Object.create(dm)
  const send = (t, chatId, options) => {
    if (chatId && typeof chatId === 'object') [chatId, options] = [undefined, chatId]
    options = options || {}
    const to = chatId || chat
    if (typeof t === 'string' && to === chat && !Object.keys(options).filter((k) => k !== 'mentions').length) return dm.reply(t, { mentions: options.mentions })
    return sock.sendMessage(to, typeof t === 'string' || typeof t === 'number' ? { text: String(t), ...options } : t, { quoted: raw })
  }
  const mtype = dm.type
  const qd = dm.quoted
  let quoted = null
  if (qd) {
    quoted = Object.assign(Object.create(qd), {
      mtype: qd.type, mediaType: qd.type, type: qd.type, msg: qd.content?.[qd.type], body: qd.text, caption: qd.text, chat,
      isImage: qd.type === 'imageMessage', isVideo: qd.type === 'videoMessage', isAudio: qd.type === 'audioMessage',
      isSticker: qd.type === 'stickerMessage', isDocument: qd.type === 'documentMessage', isMedia: MEDIA_RE.test(qd.type),
      filename: qd.content?.[qd.type]?.fileName || '', quotedBody: '', fakeObj: { key: qd.key, message: qd.content },
      message: qd.content, vM: { key: qd.key, message: qd.content },
      delete: () => sock.sendMessage(chat, { delete: qd.key }).catch(() => {})
    })
  }
  Object.assign(m, {
    prefix, command, args, text, fullArgs: text, body: dm.text, usedPrefix: prefix, isCommand: true, from: chat,
    type: mtype, mtype, msg: dm.content?.[mtype], message: raw.message, fakeObj: raw, _normSender: dm.sender,
    isImage: mtype === 'imageMessage', isVideo: mtype === 'videoMessage', isAudio: mtype === 'audioMessage',
    isSticker: mtype === 'stickerMessage', isDocument: mtype === 'documentMessage', isMedia: MEDIA_RE.test(mtype),
    quoted, quotedBody: quoted ? quoted.text || '' : '', hasQuotedMedia: !!(quoted && quoted.isMedia),
    mentions: dm.mentionedJid || [], mentionedJid: dm.mentionedJid || [],
    isOwner, isROwner: isOwner, isPremium: isOwner || !!VX.raw.users[dm.number]?.premium, isAdmin: !!(isAdmin || isOwner), isSuperAdmin: !!isAdmin, isBotAdmin, isGroup, isBanned: false,
    exp: 0, limit: false, conn,
    reply: send, react: async () => {}, copy: () => m, delete: () => sock.sendMessage(chat, { delete: dm.key }).catch(() => {}),
    sendMessage: (jid, content, options = {}) => sock.sendMessage(jid, content, options),
    getQuotedObj: async () => (quoted ? { key: quoted.key, message: quoted.content } : null),
    replyImage: (img, caption = '', o = {}) => sock.sendMessage(chat, { image: Buffer.isBuffer(img) ? img : { url: img }, caption, ...o }, { quoted: raw }),
    replyDocument: (doc, fileName = 'file', mimetype = 'application/octet-stream', o = {}) => sock.sendMessage(chat, { document: Buffer.isBuffer(doc) ? doc : { url: doc }, fileName, mimetype, ...(o.caption ? { caption: o.caption } : {}) }, { quoted: raw }),
    pluginMediaReply: (url, caption = '') => sock.sendMessage(chat, /\.(mp4|mkv|webm|mov)(\?|$)/i.test(url) ? { video: { url }, caption } : { image: { url }, caption }, { quoted: raw }),
    download: dm.download
  })
  return m
}

// ── global gaya sc lama (hanya yang belum ada) ──
let vxGlobalsDone = false
function vxGlobals(sock) {
  const g = globalThis
  g.mainSock = g.conn = g.sock = sock
  if (vxGlobalsDone) return
  vxGlobalsDone = true
  g.db = vxDb()
  const BRAND = config.botName
  const num = config.owner[0]
  const def = (k, v) => {
    if (g[k] === undefined) g[k] = v
  }
  const pf = (proto, name, fn) => { if (!proto[name]) Object.defineProperty(proto, name, { value: fn, writable: true, configurable: true, enumerable: false }) }
  const rnd = function () { return this[Math.floor(Math.random() * this.length)] }
  for (const n of ['getRandom', 'pickRandom', 'random']) pf(Array.prototype, n, rnd)
  pf(Array.prototype, 'shuffle', function () { const a = this.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a })
  pf(String.prototype, 'capitalize', function () { return this.charAt(0).toUpperCase() + this.slice(1) })
  pf(Number.prototype, 'toRupiah', function () { return 'Rp' + Number(this).toLocaleString('id-ID') })
  def('prefix', config.prefix[0])
  def('wm', BRAND); def('namebot', BRAND); def('namaBot', BRAND); def('wait', config.msg.wait); def('eror', config.msg.error)
  def('multiplier', 38); def('fsizedoc', 2024); def('bootTime', Date.now()); def('self', false); def('opts', {})
  def('stickpack', config.packname); def('stickauth', config.author)
  def('ownerNumber', num); def('nomorown', num); def('ownerInfo', { title: BRAND, subtitle: `Developer ${BRAND}`, entity_id: 0, entity_url: '' })
  Object.defineProperty(g, 'dinomdOwner', { configurable: true, get: () => vxOwners().map((n, i) => [n, config.ownerName, i === 0]) })
  def('mods', vxOwners())
  def('uiPlain', [])
  def('apiKeys', config.apiKeys || {})
  def('apikey', { vxapi: config.credentials.keys.vxapi || '' })
  def('apiKey', config.credentials.keys.vxapi || '')
  def('APIs', { faa: 'https://api-faa.my.id', deline: 'https://api.deline.web.id', kyzz: 'https://api.kyzzz.xyz', azbry: 'https://api.azbry.com', siputzx: 'https://brat.siputzx.my.id' })
  def('APIKeys', {})
  def('ghTokens', config.credentials.keys.tokengh || ''); def('userGh', ''); def('tgToken', ''); def('thumbnail', config.thumbnail)
  def('fotoreply', config.replyImage); def('saluran', config.channel.link); def('library', 'Baileys'); def('data', 'LocalJSON'); def('rtBot', 'NodeJS')
  def('panel', { domain: '', ptla: '', ptlc: '', egg: 15, loc: 1 }); def('pakasir', { slug: '', apikey: '', expired: 30 })
  def('autoTranslate', { enabled: false, source: 'id', defaultLanguage: 'id', engine: 'google' })
  def('support', {}); def('dfail', () => {}); def('plugins', {})
  def('sendAdminLog', async (text) => { for (const n of vxOwners()) await sock.sendMessage(`${n}@s.whatsapp.net`, { text: String(text) }).catch(() => {}) })
  def('getUserData', (jid) => vxUserObj(jid))
  def('kurangiLimitGlobal', () => 999999)
  def('sleep', sleep)
  def('capital', (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1))
  def('getRandom', (ext) => `${Math.floor(Math.random() * 10000)}${ext || ''}`)
  def('bytesToSize', (b, d = 2) => { if (!b) return '0 Bytes'; const k = 1024, u = ['Bytes', 'KB', 'MB', 'GB', 'TB'], i = Math.floor(Math.log(b) / Math.log(k)); return `${parseFloat((b / k ** i).toFixed(d))} ${u[i]}` })
  def('formatp', g.bytesToSize)
  def('toRupiah', (x) => `Rp${Number(x).toLocaleString('id-ID')}`)
  def('runtime', (s) => { s = Number(s); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return `${d}d ${h}h ${m}m ${x}s` })
  def('ucapan', () => { const h = new Date(Date.now() + 7 * 3600e3).getUTCHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam' })
  def('fetchJson', async (url, opt) => fetchJson(url, opt))
  def('react', async (client, m, type) => {})
  def('fkontak', { key: { remoteJid: 'status@broadcast', fromMe: false, id: 'DINOKONTAK', participant: '0@s.whatsapp.net' }, message: { contactMessage: { displayName: BRAND, vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${BRAND};;;\nFN:${BRAND}\nEND:VCARD` } } })
  def('fstatus', { key: { remoteJid: 'status@broadcast', fromMe: false, id: 'DINOSTATUS', participant: '0@s.whatsapp.net' }, message: { extendedTextMessage: { text: BRAND } } })
  try { def('thumb', fs.readFileSync(config.thumbnail)) } catch { def('thumb', Buffer.alloc(0)) }
  def('rpg', { emoticon: () => '' })
  globalThis.__dinomdCatch = (e) => log.warn(`vx: ${String(e?.message || e).slice(0, 160)}`)
}

// ── runner ──
const vxCooldown = new Map()
async function vxResolveHandler(desc) {
  let mod = await vxLoad(desc.pack, desc.rel)
  if (desc.pack === 'e6' && typeof mod === 'function') mod = await mod(vxImp, {})
  const fn = typeof mod === 'function' ? mod : mod?.handler || mod?.default?.handler || (typeof mod?.default === 'function' ? mod.default : null)
  return { mod, fn }
}
function vxRunner(spec) {
  const desc = spec.vx
  const meta = desc.meta
  return async (base) => {
    const sock = base.sock
    vxExtendSock(sock)
    vxGlobals(sock)
    const conn = vxConn(sock)
    const { m: dm, isOwner } = base
    const reply = (t, o) => dm.reply(typeof t === 'string' ? t : String(t), o)
    // preflight (meta)
    for (const k of meta.needs?.apikeys || []) {
      if (!globalThis.apiKeys?.[k]) return reply(`◈ *Fitur butuh apikey* \`${k}\`\nOwner: isi \`apiKeys.${k}\` di config.js lalu restart bot.`)
    }
    if (meta.cooldown && !isOwner) {
      const k = `${spec.names[0]}:${dm.number}`
      const wait = meta.cooldown * 1000 - (Date.now() - (vxCooldown.get(k) || 0))
      if (wait > 0) return reply(config.msg.cooldown(Math.ceil(wait / 1000)))
      vxCooldown.set(k, Date.now())
    }
    let resolved
    try {
      resolved = await vxResolveHandler(desc)
    } catch (e) {
      const pkg = /Cannot find (?:package|module) '([^']+)'/.exec(e.message)
      if (pkg) return reply(`◈ *Dependensi* \`${pkg[1]}\` *belum terpasang.*\nOwner: jalankan \`npm install ${pkg[1]}\` lalu restart bot.`)
      throw e
    }
    const { mod, fn } = resolved
    if (typeof fn !== 'function') return reply(`◈ *Fitur ini tidak punya handler.*`)
    // izin gaya DAFZZ BOT (flag pada fungsi handler)
    const isPrems = vxIsPremium(dm.sender) || isOwner
    // izin gaya DAFZZ BOT ({ config: { isOwner, isAdmin, ... } }) — wajib ditegakkan juga
    const zc = mod?.config || mod?.default?.config || fn.config || {}
    if ((zc.isOwner || zc.owner || zc.isROwner || zc.rowner) && !isOwner) return reply(config.msg.owner)
    if ((zc.isPremium || zc.premium || zc.isPrems) && !isPrems) return reply(config.msg.premium)
    if ((zc.isGroup || zc.group) && !base.isGroup) return reply(config.msg.group)
    if ((zc.isPrivate || zc.private || zc.pconly) && base.isGroup) return reply(config.msg.private)
    if ((zc.isBotAdmin || zc.botAdmin) && !base.isBotAdmin) return reply(config.msg.botAdmin)
    if ((zc.isAdmin || zc.admin) && !base.isAdmin && !isOwner) return reply(config.msg.admin)
    if (fn.rowner && !isOwner) return reply(config.msg.owner)
    if (fn.owner && !isOwner) return reply(config.msg.owner)
    if (fn.mods && !isOwner) return reply(config.msg.owner)
    if (fn.premium && !isPrems) return reply(config.msg.premium)
    if (fn.group && !base.isGroup) return reply(config.msg.group)
    if (fn.private && base.isGroup) return reply(config.msg.private)
    if (fn.botAdmin && !base.isBotAdmin) return reply(config.msg.botAdmin)
    if (fn.admin && !base.isAdmin && !isOwner) return reply(config.msg.admin)
    const m = vxBuildM(sock, conn, base)
    m.groupMetadata = base.meta || {}
    m.metadata = m.groupMetadata
    vxUserObj(dm.number)
    let zdb = null
    if (desc.pack !== 'e2' && desc.pack !== 'e6') {
      zdb = await vxZeroDb()
      try {
        if (zdb && !zdb.getUser(dm.sender)) zdb.setUser(dm.sender, { name: dm.pushName || '' })
      } catch {}
    }
    if (dm.isGroup) (VX.raw.chats[dm.chat] ||= {})
    const participants = base.participants || []
    const botJid = jidNormalizedUser(sock.user?.id || '')
    const params = {
      match: null, db: zdb || vxDb(), uptime: process.uptime() * 1000, config: vxConfigFor(desc),
      sock, conn, client: conn, m, msg: dm.raw, text: base.text, args: base.args, _args: base.args, command: base.command,
      usedPrefix: base.prefix, prefix: base.prefix, noPrefix: dm.text.slice(base.prefix.length), reply: (t, c, o) => m.reply(t, c, o),
      isOwner, isROwner: isOwner, isCreator: isOwner, isPemilik: isOwner, isMods: isOwner, isPrems, isPremium: isPrems,
      isGroup: base.isGroup, isAdmin: !!(base.isAdmin || isOwner), isRAdmin: !!base.isAdmin, isBotAdmin: base.isBotAdmin,
      groupMetadata: base.meta || {}, participants, user: participants.find((p) => jid2num(p.id) === dm.number || jid2num(p.phoneNumber) === dm.number) || {},
      bot: participants.find((p) => jid2num(p.id) === jid2num(botJid)) || {}, chatUpdate: { messages: [dm.raw] },
      chat: VX.raw.chats[dm.chat] || {}, setting: (VX.raw.settings[botJid] ||= {}), __dirname: path.join(config.legacy.dir, 'lib/ext/plugins', path.dirname(desc.rel)), __filename: path.join(config.legacy.dir, 'lib/ext/plugins', `${desc.rel}.js`)
    }
    await styleScope.run(true, () => fn.call(conn, m, params))
    void mod
  }
}
let vxZeroDbP = null
function vxZeroDb() {
  vxZeroDbP ||= Promise.resolve()
    .then(() => createRequire(path.join(config.legacy.dir, 'plugins', 'x.js'))(path.join(config.legacy.dir, 'lib/ext/src/lib/dinomd-database.js')).getDatabase())
    .catch((e) => (log.warn(`vx: database DAFZZ BOT gagal dimuat: ${e.message}`), null))
  return vxZeroDbP
}
const vxConfigCache = new Map()
function vxConfigFor(desc) {
  const file = { e1: 'config.js', e4: 'config.e4.js', e7: 'config.e7.js', e8: 'config.e8.js' }[desc.pack] || 'config.e3.js'
  if (vxConfigCache.has(file)) return vxConfigCache.get(file)
  let cfg = {}
  try {
    const mod = createRequire(path.join(config.legacy.dir, 'plugins', 'x.js'))(path.join(config.legacy.dir, 'lib/ext', file))
    cfg = mod?.default || mod || {}
  } catch {}
  vxConfigCache.set(file, cfg)
  return cfg
}

// Hook pasif (jawaban sesi, AFK, game, dll.). Modul dipersiapkan sekali,
// bukan di-resolve ulang pada setiap pesan teks yang masuk.
const vxPreparedHooks = new WeakMap()
function vxHook(desc) {
  let prepared = vxPreparedHooks.get(desc)
  if (!prepared) {
    prepared = (async () => {
      const out = []
      // Pertahankan urutan pemuatan plugin lama agar efek samping modul tetap konsisten.
      for (const it of desc.items || []) {
        const rel = typeof it === 'string' ? it : it.rel
        const fns = typeof it === 'string' ? ['before', 'all'] : it.fns || []
        try {
          let mod = await vxLoad(desc.pack, rel)
          if (typeof mod === 'function' && desc.pack === 'e6') mod = await mod(vxImp, {})
          mod = mod?.default && typeof mod.default !== 'function' ? mod.default : mod
          out.push({
            rel,
            legacy: typeof it === 'string',
            fns: fns.map((name) => ({
              name,
              fn: typeof it === 'string' ? mod?.[name] || mod?.default?.[name] : mod?.[name]
            })).filter((entry) => typeof entry.fn === 'function')
          })
        } catch {
          out.push({ rel, legacy: typeof it === 'string', fns: [] })
        }
      }
      return out
    })()
    vxPreparedHooks.set(desc, prepared)
  }

  return async ({ sock, m: dm, isOwner, isAdmin, isBotAdmin, meta, parsed, user }) => {
    if (!dm.text || parsed) return false
    vxExtendSock(sock)
    vxGlobals(sock)
    const conn = vxConn(sock)
    const base = { sock, m: dm, isOwner, isAdmin, isBotAdmin, meta, participants: meta?.participants || [], isGroup: dm.isGroup, user, text: '', args: [], command: '', prefix: config.prefix[0] }
    const hooks = await prepared
    let m = null
    const textArgs = dm.text.split(/\s+/)
    const textCommand = (textArgs[0] || '').replace(/^[.!#/$]/, '').toLowerCase()
    const dbView = vxDb()
    for (const item of hooks) {
      for (const entry of item.fns) {
        m ||= vxBuildM(sock, conn, base)
        m.isCommand = vxPrefixes.includes(dm.text[0])
        try {
          const params = item.legacy
            ? { conn, sock, m, isOwner, isAdmin, isBotAdmin, isROwner: isOwner, groupMetadata: meta || {}, participants: base.participants, usedPrefix: dm.text[0] || '.', text: dm.text, args: textArgs.slice(1), command: textCommand, db: dbView, chat: VX.raw.chats[dm.chat] || {} }
            : null
          const hit = item.legacy ? await entry.fn.call(conn, m, params) : await entry.fn(m, sock)
          if (!item.legacy && hit) return true
        } catch {}
      }
    }
    return false
  }
}

// ═══ LOAD ═══════════════════════════════════════════════════
export async function loadLegacy() {
  const dir = config.legacy.dir
  const manifestFile = path.join(dir, 'manifest.json')
  if (!fs.existsSync(manifestFile)) {
    log.warn(`Folder legacy tidak ditemukan (${dir}) — plugin V15 dilewati.`)
    return legacyInfo
  }

  bootGlobals()
  globalThis.__dinoRegistry = registry
  // Jadibot: pesan dari bot anakan diproses handler utama DAFZZ BOT (semua fitur ikut jalan)
  globalThis.__vxHandleUpsert = async (childSock, { messages = [] } = {}) => {
    if (!childSock.__isChild) {
      Object.defineProperty(childSock, '__isChild', { value: true, enumerable: false })
      const rawSend = childSock.sendMessage.bind(childSock)
      childSock.sendMessage = async (jid, content, ...rest) => {
        // Tolak reaction dari plugin; teruskan hanya reaction resmi handler.js.
        if (content && typeof content === 'object' && content.react) {
          if (content.__dafzzHandlerReaction !== true) return null
          content = { ...content }
          delete content.__dafzzHandlerReaction
          return rawSend(jid, content, ...rest)
        }
        if (content && typeof content === 'object') {
          if (styleScope.getStore()) content = vxStyleContent(content)
          content = deEmojiContent(content)
        }
        const res = await rawSend(jid, content, ...rest)
        if (res?.key?.id) trackSent(res.key.id, res.message)
        return res
      }
    }
    const handler = (await import('../handler.js')).default
    for (const msg of messages) await handler(childSock, msg)
  }
  installRedirect()
  process.chdir(dir) // plugin V15 memakai path relatif (./library/database, ./assets, dst.)
  fs.mkdirSync('library/database', { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
  const disabled = new Set((config.legacy.disabled || []).map((s) => s.toLowerCase()))
  legacyInfo.loaded = 0
  legacyInfo.failed = []
  legacyInfo.categories.clear()

  for (const rel of manifest) {
    const folderName = rel.split('/')[1] || 'legacy'
    if (folderName.toLowerCase() === 'nsfw' || BLOCKED_ADULT_FILES.has(rel)) {
      legacyInfo.skipped.push(rel)
      continue
    }
    const file = path.join(dir, rel)
    try {
      const specs = toSpecs(await importPlugin(file))
      if (!specs.length) {
        legacyInfo.skipped.push(rel)
        continue
      }
      const folder = rel.split('/')[1] || 'legacy'
      // Folder owner/ = khusus owner (sesuai namanya), kecuali sistem pasif @verify
      const forceOwner = folder === 'owner' && !/\/@verify\.js$/.test(rel)
      for (const s of specs) {
        if (forceOwner) s.owner = true
        if (folder === 'premium') s.premium = true
        const lg = config.legacy || {}
        const hit = (list) => (list || []).some((n) => s.names.map((x) => String(x).toLowerCase()).includes(String(n).toLowerCase()))
        if (hit(lg.forceOwner)) s.owner = true
        if (hit(lg.forceAdmin)) (s.admin = true), (s.group = true)
        if (hit(lg.forcePremium)) s.premium = true
        if (s.before) registry.hooks.push(makeHook(s))
        if (!s.fn || !s.names.length) continue
        const names = [...new Set(s.names.map((n) => String(n).toLowerCase()).filter(Boolean))].filter((n) => !disabled.has(n) && !registry.commands.has(n))
        if (!names.length) continue
        registerCommand(
          {
            name: names[0],
            alias: names.slice(1),
            match: s.match,
            category: folder,
            legacy: true,
            vx: !!s.vx,
            display: s.display,
            desc: s.desc,
            usage: s.usage,
            owner: s.owner,
            premium: s.premium,
            group: s.group,
            private: s.private,
            admin: s.admin,
            botAdmin: s.botAdmin,
            run: makeRun(s)
          },
          `legacy/${folder}`
        )
        legacyInfo.categories.set(folder, (legacyInfo.categories.get(folder) || 0) + 1)
      }
      legacyInfo.loaded++
    } catch (e) {
      legacyInfo.failed.push([rel, String(e?.message || e).split('\n')[0]])
    }
  }

  registry.hooks.push(gameHook)

  if (legacyInfo.failed.length) {
    try {
      fs.writeFileSync(
        path.join(config.tmpDir, 'legacy-failed.log'),
        legacyInfo.failed.map(([f, e]) => `${f}\t${e}`).join('\n')
      )
    } catch {}
  }
  log.ok(`Legacy V15: ${legacyInfo.loaded}/${manifest.length} plugin dimuat${legacyInfo.failed.length ? `, ${legacyInfo.failed.length} gagal (lihat tmp/legacy-failed.log)` : ''}`)
  markDirty()
  return legacyInfo
}
