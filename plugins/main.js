// ═══════════════════════════════════════════════════════════
// plugins/main.js • menu, setmenu, setreply, ping, owner, runtime, script
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import os from 'os'
import path from 'path'
import config from '../config.js'
import { registry, totalCommandCount } from '../lib/plugins.js'
import { renderMenu, categoryIndexText, MENU_STYLES, MENU_STYLE_NAMES, getMenuStyle, setMenuStyle, resolveMenuStyle, setMenuImage, getMenuImage } from '../lib/menu.js'
import { REPLY_STYLES, getReplyStyle, setReplyStyle, clearReplyCaches } from '../lib/reply.js'
import { getBuffer } from '../lib/myfunc.js'
import { makeReply } from '../lib/reply.js'
import { head, foot } from '../lib/style.js'
import { runtime, formatBytes, smallCaps, baileysVersion, getResources, botCpuPercent } from '../lib/myfunc.js'


const ASK_SYNONYMS = {
  install: ['install', 'instal', 'intsall', 'pasang', 'memasang', 'tambah', 'tambahkan', 'plugin', 'modul'],
  sticker: ['sticker', 'stiker', 'stikerin', 'tempel', 'gambar jadi stiker', 'waifu sticker'],
  download: ['download', 'unduh', 'dl', 'save', 'simpan', 'ambil', 'downloader'],
  tiktok: ['tiktok', 'tik tok', 'tt', 'short video'],
  instagram: ['instagram', 'ig', 'insta', 'reels'],
  youtube: ['youtube', 'yt', 'youtu', 'video youtube'],
  music: ['music', 'musik', 'lagu', 'song', 'audio', 'mp3', 'play'],
  image: ['image', 'gambar', 'foto', 'picture', 'photo', 'img'],
  text: ['text', 'teks', 'tulisan', 'font', 'huruf', 'caption', 'kata'],
  convert: ['convert', 'konversi', 'ubah', 'rubah', 'ganti format', 'converter'],
  pdf: ['pdf', 'dokumen', 'document', 'word', 'docx'],
  game: ['game', 'games', 'permainan', 'main', 'mabar', 'bermain'],
  group: ['group', 'grup', 'gc', 'anggota', 'member', 'admin grup'],
  channel: ['channel', 'saluran', 'newsletter'],
  ai: ['ai', 'artificial intelligence', 'kecerdasan buatan', 'generate ai'],
  search: ['search', 'cari', 'mencari', 'pencarian', 'stalk', 'lacak'],
  upload: ['upload', 'unggah', 'kirim file', 'hosting file'],
  apk: ['apk', 'aplikasi', 'application', 'android app'],
  bug: ['bug', 'error', 'gagal', 'rusak', 'masalah', 'perbaiki', 'fix'],
  voice: ['voice', 'suara', 'audio', 'tts', 'bicara', 'text to speech'],
  anime: ['anime', 'manga', 'waifu', 'husbu'],
  wiki: ['wiki', 'ensiklopedia', 'informasi game', 'database game'],
  owner: ['owner', 'pemilik', 'creator', 'pembuat'],
  premium: ['premium', 'vip', 'berbayar'],
  qr: ['qr', 'qrcode', 'barcode', 'kode qr'],
  weather: ['weather', 'cuaca', 'hujan', 'suhu'],
  translate: ['translate', 'terjemah', 'bahasa', 'translator'],
  calculator: ['calculator', 'kalkulator', 'hitung', 'perhitungan'],
  internet: ['internet', 'website', 'web', 'url', 'link', 'situs'],
  profile: ['profile', 'profil', 'akun', 'user'],
  random: ['random', 'acak', 'asal', 'rng'],
  fun: ['fun', 'hiburan', 'lucu', 'jokes', 'lelucon']
}

const ASK_CATEGORY_ALIASES = {
  main: ['main', 'utama', 'menu utama', 'home'],
  downloader: ['downloader', 'download', 'unduh', 'dl'],
  tools: ['tools', 'tool', 'utility', 'utilities', 'alat'],
  maker: ['maker', 'ephoto', 'canvas', 'desain', 'design'],
  sticker: ['sticker', 'stiker'],
  search: ['search', 'stalk', 'cari'],
  game: ['game', 'games', 'permainan', 'mabar'],
  fun: ['fun', 'hiburan', 'lucu'],
  wiki: ['wiki', 'info game'],
  group: ['group', 'grup', 'gc'],
  ai: ['ai', 'kecerdasan buatan'],
  music: ['music', 'musik', 'audio', 'lagu'],
  anime: ['anime', 'manga'],
  channel: ['channel', 'saluran'],
  convert: ['convert', 'converter', 'konversi'],
  cek: ['cek', 'check', 'periksa'],
  info: ['info', 'informasi'],
  owner: ['owner', 'pemilik']
}

function askNormalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+.#\s]/g, ' ').replace(/\b(gk|ga|nggak|enggak)\b/g, ' tidak ')
    .replace(/\b(yg)\b/g, ' yang ').replace(/\b(buat)\b/g, ' bikin ')
    .replace(/\s+/g, ' ').trim()
}

function askDistance(a, b, limit = 3) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let min = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost)
      min = Math.min(min, row[j])
    }
    if (min > limit) return limit + 1
    prev = row
  }
  return prev[b.length]
}

function askExpand(query) {
  const normalized = askNormalize(query)
  const terms = new Set(normalized.split(' ').filter((x) => x.length > 1))
  for (const [key, values] of Object.entries(ASK_SYNONYMS)) {
    if (values.some((v) => normalized.includes(askNormalize(v)))) {
      terms.add(key)
      for (const value of values) {
        const token = askNormalize(value)
        if (token && token.length < 22) for (const part of token.split(' ')) if (part.length > 1) terms.add(part)
      }
    }
  }
  for (const [key, values] of Object.entries(ASK_CATEGORY_ALIASES)) {
    if (values.some((v) => normalized.includes(askNormalize(v)))) {
      terms.add(key)
      for (const value of values) for (const part of askNormalize(value).split(' ')) if (part.length > 1) terms.add(part)
    }
  }
  return { normalized, terms: [...terms] }
}

function askScore(queryTerms, queryText, command, category) {
  const name = askNormalize(command.name)
  const aliases = (Array.isArray(command.alias) ? command.alias : []).map(askNormalize)
  const description = askNormalize(command.desc || command.description || '')
  const usage = askNormalize(command.usage || '')
  const cat = askNormalize(category?.title || command.category || '')
  const searchable = [name, ...aliases, description, usage, cat].join(' ')
  let score = 0
  if (name === queryText) score += 18
  if (aliases.includes(queryText)) score += 16
  if (name.includes(queryText) && queryText.length > 2) score += 9
  if (description.includes(queryText) && queryText.length > 3) score += 5
  for (const term of queryTerms) {
    if (name.split(' ').includes(term)) score += 7
    else if (aliases.some((a) => a.split(' ').includes(term))) score += 6
    else if (description.includes(term)) score += 3
    else if (usage.includes(term) || cat.includes(term)) score += 2
    else {
      let best = 0
      for (const word of searchable.split(' ')) {
        if (word.length < 3 || Math.abs(word.length - term.length) > 2) continue
        const distance = askDistance(term, word, 2)
        if (distance <= 2) best = Math.max(best, 2 - distance * 0.65)
      }
      score += best
    }
  }
  return score
}

function getAskCommandSource() {
  return [...new Set([...registry.commands.values()])]
    .filter((cmd) => cmd && cmd.name && !cmd.hidden && !cmd.customOnly)
}

function searchAskFeatures(ctx, query) {
  const { normalized, terms } = askExpand(query)
  const source = getAskCommandSource()
  const results = source.map((cmd) => {
    const category = config.menuCategories.find((item) => item.categories.includes(String(cmd.category || '').toLowerCase()))
    const score = askScore(terms, normalized, cmd, category)
    return { cmd, category, score }
  }).filter(({ cmd, score }) => {
    if (score < 2.5) return false
    if (cmd.owner && !ctx.isOwner) return false
    if (cmd.premium && !ctx.user?.premium && !ctx.isOwner) return false
    if (cmd.admin && !ctx.isAdmin && !ctx.isOwner) return false
    return true
  }).sort((a, b) => b.score - a.score || a.cmd.name.localeCompare(b.cmd.name))
  return results.slice(0, 6)
}

async function runAsk(ctx) {
  const query = String(ctx.text || ctx.args?.join(' ') || '').trim()
  if (!query) return ctx.m.reply(
    '╭┈┈⬡「 *ᴅᴀғᴢᴢ ғᴇᴀᴛᴜʀᴇ sᴇᴀʀᴄʜ* 」\n┃ ✧ Cari fitur dengan bahasa bebas.\n┃ ✧ Contoh: .ask bikin stiker\n┃ ✧ Contoh: .ask intsall plugin\n┃ ✧ Contoh: .ask download tiktok\n╰┈┈┈┈┈┈┈┈⬡'
  )
  const results = searchAskFeatures(ctx, query)
  const prefix = config.prefix[0] || '.'
  const lines = [
    '╭┈┈⬡「 *ᴅᴀғᴢᴢ ғᴇᴀᴛᴜʀᴇ sᴇᴀʀᴄʜ* 」',
    `┃ 🔎 ᴘᴇɴᴄᴀʀɪᴀɴ : ${query.slice(0, 100)}`,
    `┃ ✧ ᴛᴏᴛᴀʟ ᴅɪɪɴᴅᴇᴋs : ${getAskCommandSource().length} command`,
    '┃'
  ]
  if (results.length) {
    lines.push('┃ ✦ ʜᴀsɪʟ ᴘᴀʟɪɴɢ ʀᴇʟᴇᴠᴀɴ')
    for (const { cmd, category } of results) {
      const desc = String(cmd.desc || cmd.description || 'Deskripsi belum tersedia.').replace(/[\r\n]+/g, ' ').slice(0, 110)
      const usage = String(cmd.usage || '').trim()
      const catName = category?.title || cmd.category || 'Lainnya'
      lines.push(
        `┃ ◈ *${prefix}${cmd.name}*`,
        `┃   ${desc}`,
        `┃   Kategori: ${catName}${usage ? ` • Pakai: ${prefix}${cmd.name} ${usage}` : ''}`
      )
    }
    lines.push('┃', `┃ ✧ Buka kategori: ${prefix}menu ${results[0].category?.id || results[0].cmd.category || 'main'}`)
  } else {
    lines.push(
      '┃ ✕ Belum ada fitur yang cocok dengan kata tersebut.',
      '┃ ✧ Coba kata yang lebih singkat, nama aplikasi, atau kegunaan fitur.',
      `┃ ✧ Lihat daftar kategori: ${prefix}menulist`
    )
  }
  lines.push('╰┈┈┈┈┈┈┈┈⬡', `> ${config.botName}`)
  const reply = makeReply(ctx.sock, {
    chat: ctx.m.chat, raw: ctx.m.raw, sender: ctx.m.sender,
    number: ctx.m.number, pushName: ctx.m.pushName
  })
  return reply(lines.join('\n'), [ctx.m.sender])
}

/** Daftar gaya dalam teks biasa; tidak mengirim tombol interaktif. */
async function sendStylePicker(sock, m, { current, options, title, prefixCmd }) {
  const lines = [
    `╭┈┈⬡「 *PENGATURAN ${title.toUpperCase()}* 」`,
    `┃ ✧ Aktif: ${current}`,
    '┃',
    ...options.map((o) => `┃ ✧ ${o.id} — ${o.title}: ${prefixCmd} ${o.id}`),
    '╰┈┈┈┈┈┈┈┈⬡',
    '',
    'Kirim perintah sesuai versi yang ingin dipakai.'
  ]
  return m.reply(lines.join('\n'))
}

export default [
  {
    name: 'ask',
    alias: ['askfitur'],
    category: 'main',
    desc: 'Cari seluruh fitur bot dengan bahasa bebas dan toleransi typo',
    usage: '<pertanyaan tentang fitur>',
    run: runAsk
  },
  {
    name: 'menu',
    alias: ['help', 'start'],
    category: 'main',
    desc: 'Menu utama (gaya sesuai .setmenu)',
    usage: '[kategori|all]',
    run: renderMenu
  },
  {
    name: 'refresh',
    category: 'main',
    owner: true,
    desc: 'Bersihkan cache sementara dan log operasional bot',
    run: async ({ m }) => {
      const targets = [
        path.join(config.root, 'tmp'),
        path.join(config.root, 'legacy', 'lib', 'ext', 'temp')
      ]
      let files = 0
      let bytes = 0
      const errors = []

      // Hanya file biasa di folder temporary yang sudah ditentukan.
      // Tidak rekursif; folder session/database/config tidak disentuh.
      for (const dir of targets) {
        let names = []
        try {
          names = await fs.promises.readdir(dir)
        } catch (e) {
          if (e.code !== 'ENOENT') errors.push(path.basename(dir) + ': ' + e.message)
          continue
        }
        for (const name of names) {
          const file = path.join(dir, name)
          try {
            const stat = await fs.promises.lstat(file)
            if (!stat.isFile() || stat.isSymbolicLink()) continue
            await fs.promises.unlink(file)
            files++
            bytes += stat.size
          } catch (e) {
            errors.push(name + ': ' + e.message)
          }
        }
      }

      // Reset hanya file log operasional, bukan database pengguna.
      const logFiles = [
        path.join(config.root, 'legacy', 'lib', 'ext', 'data', 'consoleLog.json'),
        path.join(config.root, 'logs', 'error.log')
      ]
      let logs = 0
      for (const file of logFiles) {
        try {
          const stat = await fs.promises.stat(file)
          if (!stat.isFile()) continue
          await fs.promises.writeFile(file, '[]\n', 'utf8')
          logs++
        } catch (e) {
          if (e.code !== 'ENOENT') errors.push(path.basename(file) + ': ' + e.message)
        }
      }

      // Kosongkan cache album sementara yang memang hanya ada di RAM.
      const albumCache = globalThis.__albumMessageCache
      if (albumCache instanceof Map) albumCache.clear()
      const replyCacheCount = clearReplyCaches()
      // Cache log in-memory dibersihkan jika modul consoleLog sudah aktif.
      if (typeof globalThis.__dafzzClearConsoleLogCache === 'function') {
        try { globalThis.__dafzzClearConsoleLogCache() } catch (e) { errors.push('cache log: ' + e.message) }
      }

      const mb = (bytes / (1024 * 1024)).toFixed(2)
      const lines = [
        '◈ *REFRESH • CACHE CLEANER*',
        '',
        '╭┈┈⬡「 *HASIL PEMBERSIHAN* 」',
        `┃ ✧ File sementara : ${files}`,
        `┃ ✧ File log : ${logs}`,
        `┃ ✧ Ruang dibebaskan : ${mb} MB`,
        `┃ ✧ Cache album : ${albumCache instanceof Map ? 'Dikosongkan' : 'Tidak aktif'}`,
        `┃ ✧ Cache gambar : ${replyCacheCount} entri`,
        `┃ ✧ Status : ${errors.length ? 'Sebagian' : 'Berhasil'}`,
        '╰┈┈┈┈┈┈┈┈⬡'
      ]
      if (errors.length) lines.push('', `Catatan: ${errors.length} item gagal dibersihkan.`)
      lines.push('', '_Sesi WhatsApp, sesi .paircall, API key, database, dan konfigurasi tidak disentuh._')
      return m.reply(lines.join('\n'))
    }
  },
  {
    name: 'menulist',
    alias: ['menukategori'],
    category: 'main',
    desc: 'Tampilkan indeks kategori menu',
    run: ({ m }) => m.reply(categoryIndexText())
  },
  {
    name: 'allmenu',
    category: 'main',
    desc: 'Tampilkan semua fitur',
    run: (ctx) => renderMenu({ ...ctx, args: ['all'] })
  },
  {
    name: 'setmenu',
    alias: ['setmenustyle'],
    category: 'owner',
    owner: true,
    desc: 'Ganti gaya menu v1-v13 (+ reply gambar untuk ganti foto menu)',
    usage: '[v1..v13]',
    run: async ({ sock, m, args, text }) => {
      if (!text) {
        const cur = getMenuStyle()
        return sendStylePicker(sock, m, { current: cur, options: MENU_STYLES, title: 'menu style', prefixCmd: `${config.prefix[0]}setmenu` })
      }
      const st = resolveMenuStyle(args[0])
      if (!st) return m.reply(`Versi tidak valid! Gunakan ${MENU_STYLES.map((s) => s.id).join(', ')}.\nKetik ${config.prefix[0]}setmenu tanpa argumen untuk melihat pilihan dalam bentuk teks.`)
      setMenuStyle(st.id)
      let photo = false
      const src = m.type === 'imageMessage' ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (src) {
        try {
          const buf = await src.download()
          const file = path.join(config.root, 'assets', 'menu-thumb.jpg')
          fs.mkdirSync(path.dirname(file), { recursive: true })
          fs.writeFileSync(file, buf)
          setMenuImage(file)
          photo = true
        } catch {}
      }
      return m.reply(`✓ Menu style berhasil diubah ke *${MENU_STYLE_NAMES[st.id]}*` + (photo ? '\n✓ Foto menu berhasil diperbarui!' : ''))
    }
  },
  {
    name: 'setreply',
    alias: ['setreplystyle'],
    category: 'owner',
    owner: true,
    desc: 'Ganti gaya fake reply v1-v3',
    usage: '[v1|v2|v3]',
    run: async ({ sock, m, args, text }) => {
      if (!text) return sendStylePicker(sock, m, { current: getReplyStyle(), options: REPLY_STYLES, title: 'reply style', prefixCmd: `${config.prefix[0]}setreply` })
      const v = String(args[0] || '').toLowerCase()
      const st = REPLY_STYLES.find((s) => s.id === v || s.id === 'v' + v)
      if (!st) return m.reply(`Versi tidak valid! Gunakan ${REPLY_STYLES.map((s) => s.id).join(', ')}.`)
      setReplyStyle(st.id)
      return m.reply(`✓ Reply style berhasil diubah ke *${st.title}*`)
    }
  },
  {
    name: 'ping',
    alias: ['speed'],
    category: 'main',
    desc: 'Cek kecepatan respon & spesifikasi panel',
    run: async ({ m }) => {
      const recvLatency = Math.max(0, Date.now() - m.timestamp * 1000)
      const t0 = Date.now()
      await m.react('◈')
      const roundTrip = Date.now() - t0

      const r = getResources()
      const cpu = await botCpuPercent(400)
      const ramLimit = r.limit ? formatBytes(r.limit) : 'Tak terbatas'
      const ramPct = r.limit ? ` (${((r.rss / r.limit) * 100).toFixed(1)}%)` : ''
      const disk = r.disk
        ? `${formatBytes(r.disk.total - r.disk.free)} / ${formatBytes(r.disk.total)}`
        : 'N/A'

      const text = [
        `> ◈ *${smallCaps('pong')}!*`,
        '',
        `╭─「 ⌁ *${smallCaps('kecepatan')}* 」`,
        `│ ▸ *Respon* : ${roundTrip} ms`,
        `│ ▸ *Latensi pesan* : ${recvLatency} ms`,
        `│ ▸ *Runtime* : ${runtime(process.uptime())}`,
        '╰──────────────',
        '',
        `╭─「 ▣ *${smallCaps('panel')}* 」`,
        `│ ▸ *RAM Bot* : ${formatBytes(r.rss)} / ${ramLimit}${ramPct}`,
        `│ ▸ *Heap* : ${formatBytes(r.heapUsed)} / ${formatBytes(r.heapTotal)}`,
        r.containerUsed ? `│ ▸ *RAM Container* : ${formatBytes(r.containerUsed)}` : null,
        `│ ▸ *RAM Host* : ${formatBytes(r.hostTotal - r.hostFree)} / ${formatBytes(r.hostTotal)}`,
        `│ ▸ *CPU Bot* : ${cpu.toFixed(1)}%`,
        `│ ▸ *CPU* : ${r.cpuModel} (${r.cpuCores} core)`,
        `│ ▸ *Load* : ${r.load.map((v) => v.toFixed(2)).join(' • ')}`,
        `│ ▸ *Disk* : ${disk}`,
        `│ ▸ *Node* : ${process.version} • ${os.platform()}`,
        '╰──────────────'
      ]
        .filter((l) => l !== null)
        .join('\n')

      return m.reply(`${text}\n\nKetik ${config.prefix[0]}ping untuk memeriksa kembali atau ${config.prefix[0]}menu untuk membuka menu.`)
    }
  },
  {
    name: 'runtime',
    alias: ['uptime'],
    category: 'main',
    desc: 'Lama bot sudah aktif',
    run: ({ m }) => m.reply(`◷ *ʀᴜɴᴛɪᴍᴇ*\n\nBot aktif selama *${runtime(process.uptime())}*`)
  },
  {
    name: 'script',
    alias: ['sc', 'info'],
    category: 'main',
    desc: 'Informasi script bot',
    run: async ({ m }) => {
      const links = [
        ['Source', config.links.source],
        ['Saluran', config.links.channel],
        ['Grup', config.links.group],
        ['Telegram', config.links.telegram],
        ['Instagram', config.links.instagram]
      ].filter(([, url]) => url)
      return m.reply([

          `> ▣ *${smallCaps('script info')}*`,
          '',
          `▸ *Nama* : ${config.botName}`,
          `▸ *Library* : Baileys ${baileysVersion()}`,
          `▸ *Modul* : ESM • Node ${process.version}`,
          `▸ *Plugin* : ${totalCommandCount()} command`,
          '▸ *Login* : Pairing Code',
          '',
          '_Modular • Anti-crash • Pterodactyl ready_',
          '',
          ...links.map(([label, url]) => `▸ ${label}: ${url}`),
          `▸ Menu: ${config.prefix[0]}menu`
        ].join('\n'))
    }
  }
]
