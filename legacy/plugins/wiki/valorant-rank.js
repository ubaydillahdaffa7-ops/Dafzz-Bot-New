// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/valorant/rank.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m) => {
      return m.reply(`*Tier Rank Valorant*\n\n${DATA.join(' → ')}`)
  }
  handler.help = ['valorant-rank']
  handler.tags = ['wiki']
  handler.command = ['valorant-rank']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'valorant-rank')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/valorant-rank", feature)

let handler = (m, ctx) => rbRun("wiki/valorant-rank", m, ctx)

handler.command = ['valorant-rank']
handler.help = ['valorant-rank']
handler.tags = ['wiki']

export default handler
