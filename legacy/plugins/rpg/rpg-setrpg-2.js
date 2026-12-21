// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m,{conn,args})=>{
  let user = global.db.data.users[m.sender]

  let type = (args[0]||'').toLowerCase()

  if(type !== 'dinomd')
  return conn.reply(m.chat,'Gunakan:\n.setrpg DAFZZ BOT',m)

  if(user.dinomd)
  return conn.reply(m.chat,`Kamu sudah menjadi Adventurer ${global.namebot || 'Bot'}`,m)

  user.dinomd = true

  conn.reply(m.chat,`
*${(global.namebot || 'BOT').toUpperCase()} RPG* ❀

Selamat datang Adventurer!

Sekarang kamu bisa berburu monster dengan:
.huntanya
`,m)
  }

  handler.help = ['rpg-setrpg']
  handler.tags = ['rpg']
  handler.command = ['rpg-setrpg']
  handler.group = true

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-setrpg", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-setrpg", m, ctx)

handler.command = ['rpg-setrpg']
handler.help = ['rpg-setrpg']
handler.tags = ['rpg']
handler.group = true

export default handler
