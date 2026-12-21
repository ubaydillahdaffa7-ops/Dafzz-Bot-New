// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'cekkpopers',
      alias: ['kpopers', 'kpop'],
      category: 'cek',
      description: 'Cek tingkat kpopers kamu',
      usage: '.cekkpopers <nama>',
      example: '.cekkpopers Budi',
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
      if (percent >= 90) desc = 'ARMY/BLINK level max! 💜💗'
      else if (percent >= 70) desc = 'Stan berat nih! 🎤'
      else if (percent >= 50) desc = 'Casual listener~ 🎵'
      else if (percent >= 30) desc = 'Tau dikit-dikit aja 😅'
      else desc = 'Bukan kpopers 🤷'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kekpopersan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kekpopersan @${mentioned.split('@')[0]} yak? 
    
Tingkat kekpopersan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/cekkpopers", feature)

let handler = (m, ctx) => rbRun("cek/cekkpopers", m, ctx)

handler.command = ['cekkpopers', 'kpopers', 'kpop']
handler.help = ['.cekkpopers <nama>']
handler.tags = ['cek']
handler.description = 'Cek tingkat kpopers kamu'
handler.example = '.cekkpopers Budi'

export default handler
