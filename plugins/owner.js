// ═══════════════════════════════════════════════════════════
// plugins/owner.js • self/public, backup, eval (> =>), exec ($)
// ═══════════════════════════════════════════════════════════
import fs from 'fs'
import os from 'os'
import path from 'path'
import util from 'util'
import { exec as execCb } from 'child_process'
import { createRequire } from 'module'
import archiver from 'archiver'
import config from '../config.js'
import { button } from '../lib/button.js'
import { getSettings, markDirty, saveDB } from '../lib/database.js'
import { cleanSession } from '../lib/cleaner.js'
import { tmpPath, removeFile, formatBytes, getBuffer } from '../lib/myfunc.js'

const require = createRequire(import.meta.url)
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
const p = () => config.prefix[0]

function setMode(mode) {
  getSettings().mode = mode
  markDirty()
  saveDB()
}

const modeText = (mode) =>
  mode === 'self'
    ? ' *ᴍᴏᴅᴇ ꜱᴇʟꜰ*\nBot sekarang hanya merespon *Owner*.'
    : '◎ *ᴍᴏᴅᴇ ᴘᴜʙʟɪᴄ*\nBot sekarang merespon *semua pengguna*.'

function limit(text, max = 3500) {
  text = String(text)
  return text.length > max ? text.slice(0, max) + `\n… (dipotong, ${text.length - max} karakter lagi)` : text
}

async function evaluate(code, scope) {
  const names = Object.keys(scope)
  const values = Object.values(scope)
  let fn
  try {
    fn = new AsyncFunction(...names, `return (${code}\n)`) // ekspresi
  } catch {
    fn = new AsyncFunction(...names, code) // statement
  }
  return fn(...values)
}

export default [
  {
    name: 'owner',
    alias: ['creator', 'developer'],
    category: 'info',
    desc: 'Kartu profil developer DAFZZ BOT',
    run: async ({ sock, m }) => {
      const photoPath = path.join(config.root, 'owner.jpg')
      let photo = null
      try {
        if (fs.existsSync(photoPath)) photo = fs.readFileSync(photoPath)
      } catch {}
      const caption = [
        '╭━━━〔 ᴅᴇᴠᴇʟᴏᴘᴇʀ 〕━━━╮',
        '┃ ɴᴀᴍᴀ   : 𓆩 ᖽᐸɪղᘜ ༒ ᙃᴀ̷𝖿ᴢᴢ 𓆪',
        '┃ ʙᴏᴛ    : 𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪',
        '┃ ʀᴏʟᴇ   : Creator & Developer',
        '┃ ꜱᴛᴀᴛᴜꜱ : Official',
        '┃ ɴᴏᴍᴏʀ  : https://wa.me/6285743029234',
        '╰━━━━━━━━━━━━━━━━━━╯',
        '',
        '╭━━━〔 ᴄʜᴀɴɴᴇʟ ʀᴇꜱᴍɪ 〕━━━╮',
        '┃ ✧ DAFZZ BOT — Official Channel',
        '┃ ✧ https://whatsapp.com/channel/0029Vb93ACfISTkOOZTWHD0Z',
        '╰━━━━━━━━━━━━━━━━━━╯',
        '> Dukung Owner Terus Yaa  >_'
      ].join('\n')
      if (photo) {
        await sock.sendMessage(m.chat, { image: photo, caption }, { quoted: m.raw })
      } else {
        await m.reply(caption)
      }
    }
  },
  {
    name: 'self',
    category: 'owner',
    owner: true,
    desc: 'Mode self (hanya owner)',
    run: async ({ sendButtons }) => {
      setMode('self')
      await sendButtons({ text: modeText('self'), buttons: [button.reply('◎ Ganti ke Public', `${p()}public`)] })
    }
  },
  {
    name: 'public',
    category: 'owner',
    owner: true,
    desc: 'Mode public (semua pengguna)',
    run: async ({ sendButtons }) => {
      setMode('public')
      await sendButtons({ text: modeText('public'), buttons: [button.reply(' Ganti ke Self', `${p()}self`)] })
    }
  },
  {
    name: 'mode',
    category: 'owner',
    owner: true,
    desc: 'Ganti mode bot lewat tombol',
    run: async ({ sendButtons }) => {
      const now = getSettings().mode
      await sendButtons({
        text: `⌬ *ᴍᴏᴅᴇ ʙᴏᴛ*\n\n▸ Saat ini : *${now === 'self' ? 'Self' : 'Public'}*\n\n_Pilih mode di bawah._`,
        buttons: [button.reply('◎ Public', `${p()}public`), button.reply(' Self', `${p()}self`)]
      })
    }
  },
  {
    name: 'backup',
    category: 'owner',
    owner: true,
    desc: 'Kirim zip script ke chat pribadi owner',
    run: async ({ sock, m }) => {
      if (!config.owner[0]) return m.reply('OWNER_NUMBER belum diatur. Isi nomor owner di .env atau Environment Variables panel.')
      await m.reply(config.msg.wait)
      saveDB(true)
      const out = tmpPath('zip')
      try {
        await new Promise((resolve, reject) => {
          const output = fs.createWriteStream(out)
          const archive = archiver('zip', { zlib: { level: 9 } })
          output.on('close', resolve)
          output.on('error', reject)
          archive.on('error', reject)
          archive.pipe(output)
          archive.glob('**/*', {
            cwd: config.root,
            dot: true,
            ignore: ['node_modules/**', `${path.relative(config.root, config.sessionDir)}/**`, `${path.relative(config.root, config.tmpDir)}/**`, 'legacy/node_modules/**', '.git/**', '*.zip', 'package-lock.json']
          })
          archive.finalize()
        })

        const size = fs.statSync(out).size
        const date = new Date().toISOString().slice(0, 10)
        const ownerJid = `${config.owner[0]}@s.whatsapp.net`
        await sock.sendMessage(ownerJid, {
          document: { url: out },
          mimetype: 'application/zip',
          fileName: `${config.botName.replace(/\s+/g, '-')}-backup-${date}.zip`,
          caption: `▣ *ʙᴀᴄᴋᴜᴘ ꜱᴄʀɪᴘᴛ*\n▸ Ukuran : ${formatBytes(size)}\n_Folder session & node_modules tidak disertakan._`
        })
        if (m.chat !== ownerJid) await m.reply('✓ Backup dikirim ke chat pribadi owner.')
      } finally {
        removeFile(out)
      }
    }
  },
  {
    name: 'clearsession',
    alias: ['cs'],
    category: 'owner',
    owner: true,
    desc: 'Bersihkan file session sampah sekarang',
    run: async ({ m }) => {
      const { count, bytes } = cleanSession(config.sessionDir, { ...config.cleaner, maxAgeDays: 0 })
      await m.reply(` *ᴄʟᴇᴀɴ ꜱᴇꜱꜱɪᴏɴ*\n\n▸ File dihapus : ${count}\n▸ Ruang kembali : ${formatBytes(bytes)}\n\n_creds.json tidak disentuh._`)
    }
  },
  {
    name: 'eval',
    category: 'owner',
    owner: true,
    customPrefix: ['=>', '>'],
    display: ['> <kode>', '=> <ekspresi>'],
    needsText: true,
    usage: '<kode js>',
    desc: 'Eval JavaScript langsung dari chat',
    run: async ({ sock, m, text, db, config: cfg, registry, args }) => {
      try {
        const result = await evaluate(text, {
          sock, m, db, config: cfg, registry, args, fs, os, path, util, require, process, fetch
        })
        const out = typeof result === 'string' ? result : util.inspect(result, { depth: 2, maxArrayLength: 50 })
        await m.reply(limit(out))
      } catch (e) {
        await m.reply(limit(`✕ ${e.stack || e.message || e}`))
      }
    }
  },
  {
    name: 'exec',
    category: 'owner',
    owner: true,
    customPrefix: ['$'],
    display: ['$ <perintah>'],
    needsText: true,
    usage: '<perintah bash>',
    desc: 'Jalankan perintah terminal',
    run: async ({ m, text }) => {
      const output = await new Promise((resolve) => {
        execCb(text, { timeout: 60000, maxBuffer: 5 * 1024 * 1024 }, (err, stdout, stderr) => {
          resolve([stdout, stderr, err && !stderr ? err.message : ''].filter(Boolean).join('\n').trim() || '(tanpa output)')
        })
      })
      await m.reply(limit(output))
    }
  }
]
