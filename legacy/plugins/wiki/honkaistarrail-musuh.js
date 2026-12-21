// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/honkaistarrail/musuh.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Musuh Honkai: Star Rail*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q) || d.jenis.toLowerCase() === q)
      if (!hits.length) return m.reply(`Musuh "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil:\n${hits.map(d => `• ${d.nama} (${d.jenis})`).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}* (${d.jenis})\n\n• Lokasi: ${d.lokasi}\n\n${d.info}`)
  }
  handler.help = ['honkaistarrail-musuh <nama>']
  handler.tags = ['wiki']
  handler.command = ['honkaistarrail-musuh']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'honkaistarrail-musuh')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/honkaistarrail-musuh", feature)

let handler = (m, ctx) => rbRun("wiki/honkaistarrail-musuh", m, ctx)

handler.command = ['honkaistarrail-musuh']
handler.help = ['honkaistarrail-musuh']
handler.tags = ['wiki']

export default handler
