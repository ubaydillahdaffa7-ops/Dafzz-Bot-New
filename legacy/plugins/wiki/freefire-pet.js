// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/freefire/pet.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      if (!q) {
          return m.reply(`*Pet Free Fire*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      }
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Pet* "${text}" tidak ditemukan.\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Skill: ${d.skill}\n\n${d.info}`)
  }
  handler.help = ['freefire-pet <nama>']
  handler.tags = ['wiki']
  handler.command = ['freefire-pet']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'freefire-pet')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/freefire-pet", feature)

let handler = (m, ctx) => rbRun("wiki/freefire-pet", m, ctx)

handler.command = ['freefire-pet']
handler.help = ['freefire-pet']
handler.tags = ['wiki']

export default handler
