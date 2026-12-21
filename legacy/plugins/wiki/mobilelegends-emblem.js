// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/mobilelegends/emblem.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Emblem Mobile Legends*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Emblem* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*Emblem ${d.nama}*\n\n• Fokus: ${d.fokus}\n\n${d.info}`)
  }
  handler.help = ['mobilelegends-emblem <nama>']
  handler.tags = ['wiki']
  handler.command = ['mobilelegends-emblem']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'mobilelegends-emblem')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/mobilelegends-emblem", feature)

let handler = (m, ctx) => rbRun("wiki/mobilelegends-emblem", m, ctx)

handler.command = ['mobilelegends-emblem']
handler.help = ['mobilelegends-emblem']
handler.tags = ['wiki']

export default handler
