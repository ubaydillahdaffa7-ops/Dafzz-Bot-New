// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'ceksial',
      alias: ['sial', 'apes'],
      category: 'cek',
      description: 'Cek seberapa sial kamu',
      usage: '.ceksial <nama>',
      example: '.ceksial Budi',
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
          desc = 'SIAL BANGET! Mending di rumah aja! 😭'
      } else if (percent >= 70) {
          desc = 'Lagi apes nih~ 😢'
      } else if (percent >= 50) {
          desc = 'Lumayan sial 😓'
      } else if (percent >= 30) {
          desc = 'Sedikit sial 😕'
      } else {
          desc = 'Gak sial, hoki dong! 🍀'
      }
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kesialan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kesialan @${mentioned.split('@')[0]} yak? 
    
Tingkat kesialan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/ceksial", feature)

let handler = (m, ctx) => rbRun("cek/ceksial", m, ctx)

handler.command = ['ceksial', 'sial', 'apes']
handler.help = ['.ceksial <nama>']
handler.tags = ['cek']
handler.description = 'Cek seberapa sial kamu'
handler.example = '.ceksial Budi'

export default handler
