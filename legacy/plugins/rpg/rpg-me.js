// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m,{conn})=>{
  let user = global.db.data.users[m.sender]
  let e = global.rpg.emoticon

  let text = `
*${(global.namebot || 'BOT').toUpperCase()} RPG PROFILE* ❀

👤 User : @${m.sender.split('@')[0]}

${e('level')} Level : ${user.level}
${e('exp')} Exp : ${user.exp}

${e('health')} Health : ${user.health}
${e('stamina')} Stamina : ${user.stamina}

${e('money')} Money : ${user.money}
${e('bank')} Bank : ${user.bank}

${e('diamond')} Diamond : ${user.diamond}
${e('emerald')} Emerald : ${user.emerald}

${e('limit')} Limit : ${user.limit}
`.trim()

  conn.sendMessage(m.chat,{
  text,
  mentions:[m.sender]
  },{quoted:global.fstatus})
  }

  handler.help = ['rpg-me']
  handler.tags = ['rpg']
  handler.command = ['rpg-me']
  handler.group = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-me", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-me", m, ctx)

handler.command = ['rpg-me']
handler.help = ['rpg-me']
handler.tags = ['rpg']
handler.group = true

export default handler
