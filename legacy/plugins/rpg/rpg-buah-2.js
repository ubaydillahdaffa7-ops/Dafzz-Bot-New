// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { usedPrefix }) => {
      let user = global.db.data.users[m.sender];
      let ini_txt = `[ *GUDANG BUAH KAMU* ]\n\n`;
      ini_txt += `${user.pisang} Pisang\n`;
      ini_txt += `${user.anggur} Anggur\n`;
      ini_txt += `${user.mangga} Mangga\n`;
      ini_txt += `${user.jeruk} Jeruk\n`;
      ini_txt += `${user.apel} Apel\n\n`;
      ini_txt += `Ketik *${usedPrefix}jual* Untuk Menjual.`;
      m.reply(ini_txt);
  };

  handler.help = ['listbuah']
  handler.tags = ['rpg']
  handler.command = ['rpg-buah']

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/rpg-buah", feature)

let handler = (m, ctx) => rbRun("rpg/rpg-buah", m, ctx)

handler.command = ['rpg-buah']
handler.help = ['listbuah']
handler.tags = ['rpg']

export default handler
