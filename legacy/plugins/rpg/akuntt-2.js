// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { adapt } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let handler = async (m) => {
      let who = m.sender;
      const user = global.db.data.users[who];

      if (!user.tiktok || !user.tiktok.username) {
          return m.reply('❌ Anda belum memiliki akun TikTok! Gunakan perintah *.creatett <username>* untuk membuat akun.');
      }

      const { username, followers = 0, likes = 0, views = 0 } = user.tiktok;

      m.reply(`
📱 **Profil TikTok Anda** 📱

🔹 **Username**: ${username}
⭐ **Followers**: ${followers}
❤️ **Likes**: ${likes}
👁️ **Views**: ${views}

Gunakan perintah *.livett <judul>* untuk memulai siaran langsung.
    `.trim());
  };

  handler.help = ['akuntt']
  handler.tags = ['rpg']
  handler.command = ['akuntt']

  const rbPlugin = adapt(handler, { category: 'rpg' })
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("rpg/akuntt", feature)

let handler = (m, ctx) => rbRun("rpg/akuntt", m, ctx)

handler.command = ['akuntt']
handler.help = ['akuntt']
handler.tags = ['rpg']

export default handler
