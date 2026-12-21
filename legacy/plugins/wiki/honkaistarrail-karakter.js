// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/honkaistarrail/karakter.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Karakter Honkai: Star Rail*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Karakter* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Bintang: ${d.bintang}★\n• Elemen: ${d.elemen}\n• Path: ${d.jalur}\n\n${d.info}`)
  }
  handler.help = ['honkaistarrail-karakter <nama>']
  handler.tags = ['wiki']
  handler.command = ['honkaistarrail-karakter']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'honkaistarrail-karakter')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/honkaistarrail-karakter", feature)

let handler = (m, ctx) => rbRun("wiki/honkaistarrail-karakter", m, ctx)

handler.command = ['honkaistarrail-karakter']
handler.help = ['honkaistarrail-karakter']
handler.tags = ['wiki']

export default handler
