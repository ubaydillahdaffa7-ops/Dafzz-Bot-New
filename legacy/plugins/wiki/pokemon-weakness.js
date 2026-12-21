// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const CHART = JSON.parse(readFileSync(new URL('./data/pokemon/typechart.json', import.meta.url), 'utf8'))
  const TIPE = Object.keys(CHART.tipe)

  // terima nama tipe Inggris atau Indonesia
  const resolve = (w) => {
    const x = w.toLowerCase()
    const hit = TIPE.find(t => t.toLowerCase() === x)
    return hit || CHART.alias[x] || null
  }

  // pengali damage dari tiap tipe penyerang ke tipe bertahan
  const multiplier = (atk, defenders) => defenders.reduce((m, def) => {
    const c = CHART.tipe[def]
    if (c.kebal.includes(atk)) return 0
    if (c.lemah.includes(atk)) return m * 2
    if (c.tahan.includes(atk)) return m * 0.5
    return m
  }, 1)

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const words = String(text || '').trim().split(/[\s,\/]+/).filter(Boolean)
      if (!words.length) return m.reply(`*Kelemahan Pokémon*\n\nContoh: *${usedPrefix}${command} fire*\nAtau dua tipe: *${usedPrefix}${command} water flying*\n\nTipe: ${TIPE.join(', ')}`)
      if (words.length > 2) return m.reply('Maksimal dua tipe, contoh: water flying')
      const types = words.map(resolve)
      if (types.some(t => !t)) return m.reply(`Tipe tidak dikenal.\n\nTipe: ${TIPE.join(', ')}`)
      if (types.length === 2 && types[0] === types[1]) types.pop()

      const groups = { '4x': [], '2x': [], '0.5x': [], '0.25x': [], '0x': [] }
      for (const atk of TIPE) {
          const v = multiplier(atk, types)
          if (v === 4) groups['4x'].push(atk)
          else if (v === 2) groups['2x'].push(atk)
          else if (v === 0.5) groups['0.5x'].push(atk)
          else if (v === 0.25) groups['0.25x'].push(atk)
          else if (v === 0) groups['0x'].push(atk)
      }
      const label = { '4x': 'Sangat lemah (4x)', '2x': 'Lemah (2x)', '0.5x': 'Tahan (0.5x)', '0.25x': 'Sangat tahan (0.25x)', '0x': 'Kebal (0x)' }
      const rows = Object.entries(groups).filter(([, v]) => v.length).map(([k, v]) => `• ${label[k]}: ${v.join(', ')}`)
      return m.reply(`*Tipe ${types.join(' / ')}*\n\n${rows.join('\n')}`)
  }
  handler.help = ['pokemon-weakness <tipe> [tipe]']
  handler.tags = ['wiki']
  handler.command = ['pokemon-weakness']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']

  const rbPlugin = oneCommand(_plugin, 'pokemon-weakness')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/pokemon-weakness", feature)

let handler = (m, ctx) => rbRun("wiki/pokemon-weakness", m, ctx)

handler.command = ['pokemon-weakness']
handler.help = ['pokemon-weakness']
handler.tags = ['wiki']

export default handler
