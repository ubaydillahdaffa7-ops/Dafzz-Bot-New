// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/umum/kamus.json', import.meta.url), 'utf8'))
  const KEYS = Object.keys(DATA)
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ').trim()

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const raw = norm(text)
      if (!raw) {
          const info = KEYS.map(k => `• ${DATA[k].nama}: ${Object.keys(DATA[k].kata).length} kata`).join('\n')
          return m.reply(`*Kamus Bahasa Daerah*\n\nContoh:\n• *${usedPrefix}${command} makan* (semua bahasa)\n• *${usedPrefix}${command} jawa terima kasih*\n• *${usedPrefix}${command} mangan* (cari arti dari bahasa daerah)\n• *${usedPrefix}${command} list*\n\n${info}\n\nBahasa: ${KEYS.join(', ')}`)
      }
      if (raw === 'list') {
          return m.reply(KEYS.map(k => `*${DATA[k].nama}*\n${Object.keys(DATA[k].kata).join(', ')}`).join('\n\n').slice(0, 3800))
      }
      const first = raw.split(' ')[0]
      const only = KEYS.includes(first) ? first : null
      const q = only ? raw.slice(first.length).trim() : raw
      if (!q) return m.reply(`Tulis kata yang ingin dicari.\nContoh: *${usedPrefix}${command} ${only} makan*`)
      const pool = only ? [only] : KEYS
      const out = []
      for (const k of pool) {
          const kata = DATA[k].kata
          const arah = Object.entries(kata).filter(([indo]) => norm(indo) === q)
          const balik = Object.entries(kata).filter(([indo, daerah]) => String(daerah).split(/[\/,]/).some(x => norm(x) === q))
          const mirip = (arah.length || balik.length) ? [] : Object.entries(kata).filter(([indo, daerah]) => norm(indo).includes(q) || norm(daerah).includes(q)).slice(0, 5)
          for (const [indo, daerah] of arah) out.push(`• ${DATA[k].nama}: *${daerah}* (dari "${indo}")`)
          for (const [indo, daerah] of balik) if (!arah.some(([i]) => i === indo)) out.push(`• ${DATA[k].nama}: *${daerah}* berarti "${indo}"`)
          for (const [indo, daerah] of mirip) out.push(`• ${DATA[k].nama}: ${indo} → ${daerah}`)
      }
      if (!out.length) return m.reply(`Kata "${q}" belum ada di kamus.\nKetik *${usedPrefix}${command} list* untuk melihat semua kata yang tersedia.`)
      return m.reply(`*Kamus Bahasa Daerah*\nKata: ${q}\n\n${out.join('\n')}`)
  }
  handler.help = ['kamus-bahasa-daerah <kata>']
  handler.tags = ['wiki']
  handler.command = ['kamus-bahasa-daerah']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'kamus-bahasa-daerah')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/kamus-bahasa-daerah", feature)

let handler = (m, ctx) => rbRun("wiki/kamus-bahasa-daerah", m, ctx)

handler.command = ['kamus-bahasa-daerah']
handler.help = ['kamus-bahasa-daerah']
handler.tags = ['wiki']

export default handler
