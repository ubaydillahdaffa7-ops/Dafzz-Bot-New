// ═══════════════════════════════════════════════════════════
// DAFZZ BOT • Primbon / Cek Zodiak
// Menentukan zodiak dari tanggal lahir tanpa API eksternal.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { makeReply } from '../lib/reply.js'
import { smallCaps } from '../lib/myfunc.js'

const ZODIAC_RANGES = [
  { name: 'Capricorn', start: [12, 22], end: [1, 19], element: 'Tanah' },
  { name: 'Aquarius', start: [1, 20], end: [2, 18], element: 'Udara' },
  { name: 'Pisces', start: [2, 19], end: [3, 20], element: 'Air' },
  { name: 'Aries', start: [3, 21], end: [4, 19], element: 'Api' },
  { name: 'Taurus', start: [4, 20], end: [5, 20], element: 'Tanah' },
  { name: 'Gemini', start: [5, 21], end: [6, 20], element: 'Udara' },
  { name: 'Cancer', start: [6, 21], end: [7, 22], element: 'Air' },
  { name: 'Leo', start: [7, 23], end: [8, 22], element: 'Api' },
  { name: 'Virgo', start: [8, 23], end: [9, 22], element: 'Tanah' },
  { name: 'Libra', start: [9, 23], end: [10, 22], element: 'Udara' },
  { name: 'Scorpio', start: [10, 23], end: [11, 21], element: 'Air' },
  { name: 'Sagittarius', start: [11, 22], end: [12, 21], element: 'Api' }
]

function parseBirthDate(input) {
  const parts = String(input || '').trim().split(/[.\/\s-]+/)
  if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) return null

  const [day, month, year] = parts.map(Number)
  const now = new Date()
  const currentYear = now.getFullYear()
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) return null
  if (year < 1900 || year > currentYear || month < 1 || month > 12) return null

  const maxDay = new Date(year, month, 0).getDate()
  if (day < 1 || day > maxDay) return null
  if (year === currentYear && (month > now.getMonth() + 1 || (month === now.getMonth() + 1 && day > now.getDate()))) return null

  return { day, month, year }
}

function findZodiac(month, day) {
  const value = month * 100 + day
  return ZODIAC_RANGES.find(({ start, end }) => {
    const first = start[0] * 100 + start[1]
    const last = end[0] * 100 + end[1]
    return first <= last ? value >= first && value <= last : value >= first || value <= last
  })
}

export default [{
  name: 'cekzodiak',
  alias: ['zodiakcek', 'ceksign'],
  category: 'primbon',
  desc: 'Cek zodiak berdasarkan tanggal lahir tanpa API key',
  usage: '<tgl-bulan-tahun>',
  run: async (ctx) => {
    const input = String(ctx.text || ctx.args?.join(' ') || '').trim()
    const birth = parseBirthDate(input)
    if (!birth) {
      return ctx.m.reply(
        `╭┈┈⬡「 *ᴄᴇᴋ ᴢᴏᴅɪᴀᴋ* 」\n┃ ✧ Format tanggal tidak valid.\n┃ ✧ Gunakan: ${ctx.prefix}cekzodiak 13-09-2012\n┃ ✧ Format lain: 13/09/2012 atau 13 09 2012\n╰┈┈┈┈┈┈┈┈⬡`
      )
    }

    const zodiac = findZodiac(birth.month, birth.day)
    if (!zodiac) throw new Error('Rentang zodiak tidak ditemukan.')

    const date = `${String(birth.day).padStart(2, '0')}-${String(birth.month).padStart(2, '0')}-${birth.year}`
    const formatRange = ([month, day]) => `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}`
    const caption = [
      `╭┈┈⬡「 ◎ *${smallCaps('hasil cek zodiak')}* 」`,
      '┃',
      `┃ ✧ ᴛᴀɴɢɢᴀʟ ʟᴀʜɪʀ : ${date}`,
      `┃ ✧ ᴢᴏᴅɪᴀᴋ       : *${zodiac.name.toUpperCase()}*`,
      `┃ ✧ ᴇʟᴇᴍᴇɴ        : ${zodiac.element}`,
      '┃',
      `┃ ✧ ᴘᴇʀɪᴏᴅᴇ       : ${formatRange(zodiac.start)} s.d. ${formatRange(zodiac.end)}`,
      '╰┈┈┈┈┈┈┈┈⬡',
      '',
      '_Hasil memakai rentang zodiak Barat umum; tanggal batas dapat sedikit berbeda menurut sumber._',
      `> ${config.botName}`
    ].join('\n')

    const reply = makeReply(ctx.sock, {
      chat: ctx.m.chat,
      raw: ctx.m.raw,
      sender: ctx.m.sender,
      number: ctx.m.number,
      pushName: ctx.m.pushName
    })
    await reply(caption, [ctx.m.sender])
  }
}]
