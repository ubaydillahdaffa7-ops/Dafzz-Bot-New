// ═══════════════════════════════════════════════════════════
// plugins/main.js • menu, setmenu, setreply, ping, owner, runtime, script
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import os from 'os'
import path from 'path'
import config from '../config.js'
import { button } from '../lib/button.js'
import { registry } from '../lib/plugins.js'
import { renderMenu, MENU_STYLES, MENU_STYLE_NAMES, getMenuStyle, setMenuStyle, resolveMenuStyle, setMenuImage, getMenuImage } from '../lib/menu.js'
import { REPLY_STYLES, getReplyStyle, setReplyStyle } from '../lib/reply.js'
import { getBuffer } from '../lib/myfunc.js'
import { loadImage } from '../lib/button.js'
import { head, foot } from '../lib/style.js'
import { runtime, formatBytes, smallCaps, baileysVersion, getResources, botCpuPercent } from '../lib/myfunc.js'

const mbuilder = async () => import(new URL('../legacy/library/baileys-mbuilder/index.js', import.meta.url).href)

/** Picker gaya (daftar pilihan) — sama seperti sendStylePickerA2UI sc lama */
async function sendStylePicker(sock, m, { current, options, title, prefixCmd }) {
  const up = title.toUpperCase()
  const { ButtonV2 } = await mbuilder()
  const btn = new ButtonV2(sock)
  const d = new Date(Date.now() + 7 * 3600 * 1000)
  const jam = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map((v) => String(v).padStart(2, '0')).join(' : ')
  let thumb = null
  try {
    thumb = await loadImage(getMenuImage())
  } catch {}
  btn.loadFrom({
    buttonsMessage: {
      locationMessage: { degreesLatitude: 0, degreesLongitude: 0, name: config.botName, address: jam, jpegThumbnail: thumb },
      contentText: `\`⌜ sᴇᴛ ${up} ⌟\`\n> ◦ ʙᴏᴛ : ${config.botName}\n> ◦ sᴀᴀᴛ ɪɴɪ : *${current}*\n> ◦ ᴘɪʟɪʜ ${up} ᴅɪ ʙᴀᴡᴀʜ :`,
      footerText: `Bot: ${config.botName} | © ${new Date().getFullYear()}`,
      buttons: [
        {
          buttonId: 'select_style',
          buttonText: { displayText: `☰ Pilih ${title}` },
          nativeFlowInfo: {
            name: 'single_select',
            paramsJson: JSON.stringify({
              title: `Pilih ${title}`,
              sections: [{ title: `Saat ini: ${current}`, rows: options.map((o) => ({ title: o.title, description: o.desc || `➜ ${config.botName}`, id: `${prefixCmd} ${o.id}` })) }]
            })
          },
          type: 1
        }
      ],
      headerType: 6,
      contextInfo: { mentionedJid: [m.sender] }
    }
  })
  await btn.send(m.chat)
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
      if (!st) return m.reply(`Versi tidak valid! Gunakan ${MENU_STYLES.map((s) => s.id).join(', ')}.\nKetik ${config.prefix[0]}setmenu tanpa argumen untuk memilih lewat tombol.`)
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
    run: async ({ sock, m, sendButtons }) => {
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

      await sendButtons({
        text,
        buttons: [button.reply('↻ Ping Lagi', `${config.prefix[0]}ping`), button.reply('☰ Menu', `${config.prefix[0]}menu`)]
      })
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
    name: 'owner',
    alias: ['creator'],
    category: 'main',
    desc: 'Kartu profil developer + kontak owner',
    run: async ({ sock, m, sendButtons }) => {
      const num = config.owner[0]
      const photoUrl = 'https://docku.web.id/69036696953e.png'
      const caption = [
        '╭━━━〔 ᴅᴇᴠᴇʟᴏᴘᴇʀ 〕━━━╮',
        `┃ ɴᴀᴍᴀ : ${config.ownerName}`,
        `┃ ʙᴏᴛ  : ${config.botName}`,
        '┃ ʀᴏʟᴇ : Creator & Developer',
        '┃ ꜱᴛᴀᴛᴜꜱ : Official',
        '╰━━━━━━━━━━━━━━━━━━╯',
        '',
        'Terima kasih sudah menggunakan DAFZZ BOT.',
        `Saluran resmi: ${config.channel.link}`
      ].join('\\n')
      try {
        const photo = await getBuffer(photoUrl, { timeout: 15000 })
        await sock.sendMessage(m.chat, { image: photo, caption }, { quoted: m.raw })
      } catch {
        await m.reply(caption)
      }
      const buttons = [button.url('◈ Chat Owner', `https://wa.me/${num}`), button.reply('☰ Menu', `${config.prefix[0]}menu`)]
      if (config.links.channel) buttons.push(button.url('◈ Saluran', config.links.channel))
      buttons.push(button.url('Telegram', config.links.telegram), button.url('Instagram', config.links.instagram))
      await sendButtons({ text: `> ♔ *${smallCaps('owner bot')}*\\n\\n▸ *Nama* : ${config.ownerName}\\n▸ *Nomor* : +${num}\\n\\n_Hubungi owner untuk kerja sama atau laporan bug._`, buttons })
    }
  },
  {
    name: 'script',
    alias: ['sc', 'info'],
    category: 'main',
    desc: 'Informasi script bot',
    run: async ({ sendButtons }) => {
      const buttons = [button.reply('☰ Menu', `${config.prefix[0]}menu`)]
      if (config.links.source) buttons.unshift(button.url('⌘ Source', config.links.source))
      if (config.links.channel) buttons.push(button.url('◈ Saluran', config.links.channel))
      if (config.links.group) buttons.push(button.url('◉ Grup', config.links.group))
      buttons.push(button.url('Telegram', config.links.telegram), button.url('Instagram', config.links.instagram))
      await sendButtons({
        text: [
          `> ▣ *${smallCaps('script info')}*`,
          '',
          `▸ *Nama* : ${config.botName}`,
          `▸ *Library* : Baileys ${baileysVersion()}`,
          `▸ *Modul* : ESM • Node ${process.version}`,
          `▸ *Plugin* : ${registry.list.length} command`,
          '▸ *Login* : Pairing Code',
          '',
          '_Modular • Anti-crash • Pterodactyl ready_'
        ].join('\n'),
        buttons
      })
    }
  }
]
