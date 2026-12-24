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
import { head, foot } from '../lib/style.js'
import { runtime, formatBytes, smallCaps, baileysVersion, getResources, botCpuPercent } from '../lib/myfunc.js'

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
