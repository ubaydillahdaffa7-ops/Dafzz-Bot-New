// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn, args, isOwner, command }) => {
      if (!isOwner) return m.reply(global.mess.owner);

      if (!args[0]) return m.reply(`Gunakan: *.${command} 628xxx*`);

      let jid = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
      let user = global.db.data.users[jid];

      if (!user) return m.reply(`⚠️ User dengan nomor ${args[0]} belum pernah menggunakan bot.`);

      user.lastBansos = 0;
      m.reply(`✅ Bansos untuk ${args[0]} telah di-reset. Mereka bisa klaim ulang sekarang.`);
  };

  handler.help = ['resetbansos <nomor>'];
  handler.tags = ['rpg']
  handler.command = /^resetbansos$/i;
  handler.owner = true;

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/resetbansos", feature)

let handler = (m, ctx) => rbRun("rpg/resetbansos", m, ctx)

handler.command = ['resetbansos']
handler.help = ['resetbansos <nomor>']
handler.tags = ['rpg']
handler.owner = true

export default handler
