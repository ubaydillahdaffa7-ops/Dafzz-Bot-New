// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m) => {
      if (new Date() - global.db.data.users[m.sender].lastnguli > 86400000) {
          global.db.data.users[m.sender].limit += 10;
          m.reply('_Selamat Kamu Mendapatkan +10 Limit_');
          global.db.data.users[m.sender].lastnguli = Date.now();
      } else m.reply('Kamu Sudah Mengklaim Upah Nguli Hari Ini');
  };
  handler.help = ['rpg-nguli']
  handler.tags = ['rpg']
  handler.command = ['rpg-nguli']
  handler.group = true;

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-nguli", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-nguli", m, ctx)

handler.command = ['rpg-nguli']
handler.help = ['rpg-nguli']
handler.tags = ['rpg']
handler.group = true

export default handler
