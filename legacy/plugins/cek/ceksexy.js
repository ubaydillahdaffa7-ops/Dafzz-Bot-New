// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'ceksexy',
      alias: ['sexy', 'hot'],
      category: 'cek',
      description: 'Cek seberapa sexy kamu',
      usage: '.ceksexy <nama>',
      example: '.ceksexy Budi',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }

  async function handler(m) {
          const percent = Math.floor(Math.random() * 101)
      const mentioned = m.mentionedJid[0] || m.sender
                      
      let desc = ''
      if (percent >= 90) {
          desc = 'SEXY ABIS! 🔥🔥🔥'
      } else if (percent >= 70) {
          desc = 'Hot banget! 😏'
      } else if (percent >= 50) {
          desc = 'Lumayan menggoda~ 😊'
      } else if (percent >= 30) {
          desc = 'Biasa aja sih 🙂'
      } else {
          desc = 'Mungkin cute bukan sexy 😅'
      }
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kesexyan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kesexyan @${mentioned.split('@')[0]} yak? 
    
Tingkat kesexyan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/ceksexy", feature)

let handler = (m, ctx) => rbRun("cek/ceksexy", m, ctx)

handler.command = ['ceksexy', 'sexy', 'hot']
handler.help = ['.ceksexy <nama>']
handler.tags = ['cek']
handler.description = 'Cek seberapa sexy kamu'
handler.example = '.ceksexy Budi'

export default handler
