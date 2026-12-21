// rpg/rpg-setrpg — satu file: metadata + kode fitur (gabungan dari engine2/plugins/rpg/rpg-setrpg.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "setrpg"
  ],
  "category": "rpg",
  "owner": false,
  "group": true,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur setrpg (dari DAFZZ BOT-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/rpg-setrpg", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/rpg-setrpg.js'
  const __vxExports = {};
  let handler = async (m,{conn,args})=>{
  
  let user = global.db.data.users[m.sender]
  
  let type = (args[0]||'').toLowerCase()
  
  if(type !== 'dino')
  return conn.reply(m.chat,'Gunakan:\n.setrpg dino',m)
  
  if(user.dinomd)
  return conn.reply(m.chat,'Kamu sudah menjadi Adventurer DAFZZ BOT',m)
  
  user.dinomd = true
  
  conn.reply(m.chat,`
  [bunga] *DAFZZ BOT RPG* ❀
  
  Selamat datang Adventurer!
  
  Sekarang kamu bisa berburu monster dengan:
  .huntanya
  `,m)
  
  }
  
  handler.help = ['setrpg']
  handler.tags = ['rpg']
  handler.command = /^(setrpg)$/i
  handler.group = true
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
