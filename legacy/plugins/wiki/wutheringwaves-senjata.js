// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/wutheringwaves/senjata.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Tipe Senjata Wuthering Waves*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Tipe Senjata* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n${d.info}`)
  }
  handler.help = ['wutheringwaves-senjata <nama>']
  handler.tags = ['wiki']
  handler.command = ['wutheringwaves-senjata']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'wutheringwaves-senjata')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/wutheringwaves-senjata", feature)

let handler = (m, ctx) => rbRun("wiki/wutheringwaves-senjata", m, ctx)

handler.command = ['wutheringwaves-senjata']
handler.help = ['wutheringwaves-senjata']
handler.tags = ['wiki']

export default handler
