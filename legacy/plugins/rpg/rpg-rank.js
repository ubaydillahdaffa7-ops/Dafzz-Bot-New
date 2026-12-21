// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m,{conn})=>{
  let user = global.db.data.users[m.sender]

  let rank = 'F'

  if(user.exp > 5000) rank='E'
  if(user.exp > 10000) rank='D'
  if(user.exp > 20000) rank='C'
  if(user.exp > 40000) rank='B'
  if(user.exp > 70000) rank='A'
  if(user.exp > 120000) rank='S'

  conn.reply(m.chat,`
❀ *ADVENTURER STATUS* ❀

👤 @${m.sender.split('@')[0]}

🏅 Rank : ${rank}
Exp : ${user.exp}
💰 Money : ${user.money}
❤️ Health : ${user.health}
`,m,{mentions:[m.sender]})
  }

  handler.help = ['rpg-rank']
  handler.tags = ['rpg']
  handler.command = ['rpg-rank']
  handler.group = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-rank", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-rank", m, ctx)

handler.command = ['rpg-rank']
handler.help = ['rpg-rank']
handler.tags = ['rpg']
handler.group = true

export default handler
