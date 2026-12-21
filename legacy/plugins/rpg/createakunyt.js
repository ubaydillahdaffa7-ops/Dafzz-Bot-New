// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m, { conn, command, args, usedPrefix }) => {
      let user = global.db.data.users[m.sender];

      try {
          if (command === 'createakun') {
              if (args.length === 0) {
                  return m.reply("Silakan masukkan nama akun YouTube Anda.\nContoh: .createakun Ponta Yete");
              }

              let youtubeAccountName = args.join(' ');

              user.youtube_account = youtubeAccountName;
              m.reply(`Akun YouTube Anda telah berhasil dibuat/diedit\nchannel: ${youtubeAccountName}`);
          } else if (/live/i.test(command) && args[0] === 'youtuber') {
              if (!user.youtube_account) {
                  return m.reply("Buat akun terlebih dahulu\nKetik: .createakun");
              }

          } else {
              return await m.reply("Perintah tidak dikenali.\n*.akunyt*\n> ᴜɴᴛᴜᴋ ᴍᴇɴɢᴇᴄᴇᴋ ᴀᴋᴜɴ ʏᴏᴜᴛᴜʙᴇ ᴀɴᴅᴀ\n*.live [judul live]*\n> ᴜɴᴛᴜᴋ ᴍᴇᴍᴜʟᴀɪ ᴀᴋᴛɪᴠɪᴛᴀs ʟɪᴠᴇ sᴛʀᴇᴀᴍɪɴɢ.");
          }
      } catch (err) {
          m.reply("Error\n\n\n" + err.stack);
      }
  };

  handler.help = ['createakunyt createakun']
  handler.tags = ['rpg']
  handler.command = ['createakunyt', 'createakun']
  handler.as = 'createakun'
  handler.register = true;
  handler.group = true;

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/createakunyt", feature)

let handler = (m, ctx) => rbRun("rpg/createakunyt", m, ctx)

handler.command = ['createakunyt', 'createakun']
handler.help = ['createakunyt createakun']
handler.tags = ['rpg']
handler.group = true
handler.as = 'createakun'

export default handler
