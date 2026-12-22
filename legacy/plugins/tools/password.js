// DAFZZ BOT
import { randomInt } from 'node:crypto'

export default {
  command: ['password'],
  category: 'tools',
  execute: async (denn, m, { text, prefix }) => {
    const raw = String(text || '').trim()
    const len = raw ? Number(raw) : 12

    if (!Number.isInteger(len) || len < 8 || len > 64) {
      return m.reply(`Masukkan panjang password antara 8-64 karakter.\\nContoh: ${prefix}password 16`)
    }

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%'
    const pass = Array.from({ length: len }, () => chars[randomInt(chars.length)]).join('')
    await m.reply(`🔐 Password (${len}):\\n\`${pass}\``)
  }
}
