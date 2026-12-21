// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m,{conn})=>{
  let user = global.db.data.users[m.sender]

  if(user.guild)
  return conn.reply(m.chat,'Kamu sudah menjadi Adventurer Guild',m)

  user.guild = true
  user.rank = 'F'

  conn.reply(m.chat,`
*${(global.namebot || 'BOT').toUpperCase()} ADVENTURER GUILD* ❀

Selamat datang Adventurer!

Rank kamu sekarang : *F*

Gunakan:
.hunt → berburu monster
.rank → cek rank
`,m)
  }

  handler.help = ['rpg-guild']
  handler.tags = ['rpg']
  handler.command = ['rpg-guild']
  handler.group = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-guild", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-guild", m, ctx)

handler.command = ['rpg-guild']
handler.help = ['rpg-guild']
handler.tags = ['rpg']
handler.group = true

export default handler
