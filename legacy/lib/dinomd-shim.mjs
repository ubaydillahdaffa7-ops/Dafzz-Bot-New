// Penyambung plugin bergaya "feature wrapper" ke bridge legacy DINO MD.
const features = new Map()
const built = new Map()

for (const [k, v] of Object.entries({ namebot: 'DINO MD', namaBot: 'DINO MD', botName: 'DINO MD', ownername: 'DINO MD' })) {
  if (globalThis[k] === undefined) globalThis[k] = v
}

globalThis.msg ??= { wait: 'Memproses...', owner: 'Fitur ini khusus owner.', group: 'Fitur ini khusus di dalam grup.', admin: 'Fitur ini khusus admin grup.', botadmin: 'Bot harus jadi admin grup dulu.', private: 'Fitur ini khusus chat pribadi.', limit: 'Limit kamu habis.' }
globalThis.multiplier ??= 38
const ICON = { level: '◈', limit: '◇', health: '♥', stamina: '▰', exp: '✦', money: '$', bank: '▣', potion: '◉', diamond: '◆' }
globalThis.rpg ??= { emoticon: (k) => ICON[String(k).toLowerCase()] || '✧' }

export function rbRegister(id, feature) {
  features.set(id, feature)
}

export async function rbRun(id, m, ctx) {
  if (!built.has(id)) {
    const f = features.get(id)
    if (typeof f !== 'function') throw new Error('fitur tidak terdaftar: ' + id)
    built.set(id, Promise.resolve(f({ rbG: globalThis, rbLib: {} })))
  }
  const p = await built.get(id)
  return p(m, ctx)
}

const list = (v) => (v === undefined || v === null ? [] : [].concat(v))

export function wrapClassic(handler) {
  const plugin = async (m, ctx) => {
    if (!ctx.command) return false
    return handler(m, { ...ctx, conn: ctx.conn || ctx.sock, usedPrefix: ctx.prefix, args: ctx.args, quoted: m.quoted || m, q: ctx.text })
  }
  for (const k of ['command', 'tags', 'help', 'owner', 'rowner', 'premium', 'group', 'private', 'admin']) plugin[k] = handler[k]
  return plugin
}

export function oneCommand(plugin, name, opts = {}) {
  const main = String(name).toLowerCase()
  const old = plugin.command instanceof RegExp ? [] : [...new Set(list(plugin.command).map((c) => String(c).toLowerCase()))]
  const subs = opts.subs === false ? [] : old.filter((c) => c !== main)
  const wrapped = async (m, ctx) => plugin(m, ctx)
  Object.assign(wrapped, plugin)
  wrapped.command = [main, ...subs]
  return wrapped
}

export const config = {
  get bot() { return { name: 'DINO MD', version: globalThis.versi || '1.0.0', developer: 'DINO MD' } },
  get sticker() { return { packname: globalThis.stickerPack?.packname || 'DINO MD', author: globalThis.stickerPack?.author || 'DINO MD' } },
  get saluran() { return { id: '', name: 'DINO MD', link: '' } },
  get assets() { return {} },
  messages: { wait: 'Tunggu sebentar...', error: 'Terjadi kesalahan' },
  APIkey: new Proxy({}, { get: (_t, k) => (typeof k === 'string' ? globalThis.apiKeys?.[k] || '' : undefined), has: () => true })
}

export function te(prefix, command, pushName) {
  return `Perintah ${prefix || '.'}${command || '?'} sedang bermasalah, coba lagi nanti ${pushName || ''}`.trim()
}

export function clockString(ms) {
  const total = Number(ms)
  if (!Number.isFinite(total) || total <= 0) return '0 detik'
  const sec = Math.ceil(total / 1000)
  const d = Math.floor(sec / 86400), h = Math.floor(sec / 3600) % 24, mi = Math.floor(sec / 60) % 60, c = sec % 60
  return [d && `${d} hari`, h && `${h} jam`, mi && `${mi} menit`, c && `${c} detik`].filter(Boolean).join(' ')
}

const cooldowns = new Map()
export function wrapPlugin(pluginConfig, handler) {
  const names = [...list(pluginConfig.name), ...list(pluginConfig.alias)].map((n) => String(n).toLowerCase())
  const plugin = async (m, ctx) => {
    if (!ctx.command) return false
    const sec = Number(pluginConfig.cooldown) || 0
    if (sec && !ctx.isOwner) {
      const key = `${ctx.sender}:${ctx.command}`
      const until = cooldowns.get(key) || 0
      if (until > Date.now()) return ctx.reply(`Tunggu ${Math.ceil((until - Date.now()) / 1000)} detik lagi sebelum memakai *${ctx.prefix}${ctx.command}* lagi.`)
      cooldowns.set(key, Date.now() + sec * 1000)
    }
    return handler(m, { ...ctx, sock: ctx.sock || ctx.conn, config })
  }
  plugin.command = pluginConfig.isEnabled === false ? [] : names
  plugin.tags = [pluginConfig.category || 'misc']
  plugin.help = [pluginConfig.usage || names[0]]
  plugin.owner = !!pluginConfig.isOwner
  plugin.premium = !!pluginConfig.isPremium
  plugin.group = !!pluginConfig.isGroup
  plugin.private = !!pluginConfig.isPrivate
  plugin.admin = !!pluginConfig.isAdmin
  return plugin
}

export function adapt(handler) {
  const plugin = async (m, ctx) => {
    if (!ctx.command) return false
    return handler.call(ctx.conn, m, { ...ctx, conn: ctx.conn || ctx.sock, usedPrefix: ctx.prefix, isPrems: !!ctx.isPremium, isROwner: !!ctx.isOwner })
  }
  for (const k of ['command', 'tags', 'help', 'owner', 'rowner', 'premium', 'group', 'private', 'admin']) plugin[k] = handler[k]
  return plugin
}

export function mergePlugins(...args) {
  const category = typeof args[0] === 'string' ? args.shift() : null
  const subs = args.filter((s) => typeof s === 'function' && list(s.command).length > 0)
  const plugin = async (m, ctx) => {
    const sub = subs.find((s) => list(s.command).map((c) => String(c).toLowerCase()).includes(String(ctx.command).toLowerCase()))
    if (!sub) return false
    if (sub.owner && !ctx.isOwner) return ctx.reply(globalThis.msg.owner)
    if (sub.premium && !ctx.isPremium) return ctx.reply('Fitur ini khusus premium.')
    if (sub.group && !m.isGroup) return ctx.reply(globalThis.msg.group)
    if (sub.admin && !ctx.isAdmin) return ctx.reply(globalThis.msg.admin)
    if (sub.private && m.isGroup) return ctx.reply(globalThis.msg.private)
    return sub(m, ctx)
  }
  plugin.command = [...new Set(subs.flatMap((s) => list(s.command).map(String)))]
  plugin.tags = category ? [category] : subs[0]?.tags || ['misc']
  return plugin
}
