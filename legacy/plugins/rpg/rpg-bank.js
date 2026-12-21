// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn }) => {
  let user = global.db.data.users[m.sender]
  let e = global.rpg.emoticon

  let text = `
*${(global.namebot || 'BOT').toUpperCase()} RPG BANK* ❀

${e('money')} Money : ${user.money}
${e('bank')} Bank  : ${user.bank}
💳 ATM : ${user.atm > 0 ? '✔️' : '❌'}

Gunakan:
.deposit jumlah
.withdraw jumlah
.buyatm
.upgradeatm
`.trim()

  conn.reply(m.chat, text, global.fstatus)
  }

  handler.help = ['rpg-bank']
  handler.tags = ['rpg']
  handler.command = ['rpg-bank']
  handler.group = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-bank", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-bank", m, ctx)

handler.command = ['rpg-bank']
handler.help = ['rpg-bank']
handler.tags = ['rpg']
handler.group = true

export default handler
