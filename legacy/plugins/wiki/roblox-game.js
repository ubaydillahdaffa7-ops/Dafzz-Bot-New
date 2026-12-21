// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/roblox/game.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const names = (list) => list.map(d => d.nama).join(', ')
      const find = (list) => {
          const exact = list.filter(d => d.nama.toLowerCase() === q || (d.alias || []).includes(q))
          return exact.length ? exact : list.filter(d => d.nama.toLowerCase().includes(q))
      }
      if (!q) return m.reply(`*Game Populer Roblox*\n\nContoh: *${usedPrefix}${command} blox fruits*\n\nTersedia:\n${names(DATA)}`)
      const hits = find(DATA)
      if (!hits.length) return m.reply(`*Game* "${text}" tidak ditemukan.\n\nTersedia:\n${names(DATA)}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Genre: ${d.genre}\n\n${d.info}`)
  }
  handler.help = ['roblox-game <nama>']
  handler.tags = ['wiki']
  handler.command = ['roblox-game']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'roblox-game')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/roblox-game", feature)

let handler = (m, ctx) => rbRun("wiki/roblox-game", m, ctx)

handler.command = ['roblox-game']
handler.help = ['roblox-game']
handler.tags = ['wiki']

export default handler
