// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'cekwibu',
      alias: ['wibu', 'weeb'],
      category: 'cek',
      description: 'Cek seberapa wibu kamu',
      usage: '.cekwibu <nama>',
      example: '.cekwibu Budi',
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
          desc = 'WIBU SEJATI! Ara ara~ 🎌'
      } else if (percent >= 70) {
          desc = 'Wibu parah! Kimochi~ 😍'
      } else if (percent >= 50) {
          desc = 'Lumayan wibu 🌸'
      } else if (percent >= 30) {
          desc = 'Sedikit wibu 😊'
      } else {
          desc = 'Bukan wibu, normal! 😎'
      }
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kewibuan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kewibuan @${mentioned.split('@')[0]} yak? 
    
Tingkat kewibuan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/cekwibu", feature)

let handler = (m, ctx) => rbRun("cek/cekwibu", m, ctx)

handler.command = ['cekwibu', 'wibu', 'weeb']
handler.help = ['.cekwibu <nama>']
handler.tags = ['cek']
handler.description = 'Cek seberapa wibu kamu'
handler.example = '.cekwibu Budi'

export default handler
