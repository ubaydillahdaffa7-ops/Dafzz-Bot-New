// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/freefire/karakter.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      if (!q) {
          return m.reply(`*Karakter Free Fire*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      }
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Karakter* "${text}" tidak ditemukan.\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Jenis: ${d.jenis}\n• Skill: ${d.skill}${d.role ? `\n• Role: ${d.role}` : ''}${d.meta ? `\n• Meta: ${d.meta}` : ''}\n\n${d.info}`)
  }
  handler.help = ['freefire-karakter <nama>']
  handler.tags = ['wiki']
  handler.command = ['freefire-karakter']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'freefire-karakter')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/freefire-karakter", feature)

let handler = (m, ctx) => rbRun("wiki/freefire-karakter", m, ctx)

handler.command = ['freefire-karakter']
handler.help = ['freefire-karakter']
handler.tags = ['wiki']

export default handler
