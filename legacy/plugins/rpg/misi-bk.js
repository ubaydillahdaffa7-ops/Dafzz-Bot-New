// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn, usedPrefix }) => {
      let caption = `
🚨 Silahkan Pilih Misi Kamu:

🛵 Ojek
🚀 Roket
👮 Polisi
🚶 Rob
☠️ Hitman
🚖 Taxy

Contoh:
${usedPrefix}ojek
`.trim()
      m.reply(caption)
  }
  handler.help = ['misi']
  handler.tags = ['rpg']
  handler.command = ['misi-bk']
  handler.register = true
  handler.group = true
  handler.rpg = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/misi-bk", feature)

let handler = (m, ctx) => rbRun("rpg/misi-bk", m, ctx)

handler.command = ['misi-bk']
handler.help = ['misi']
handler.tags = ['rpg']
handler.group = true

export default handler
