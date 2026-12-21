// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'ceksocmed',
      alias: ['sosmed', 'medsos'],
      category: 'cek',
      description: 'Cek tingkat kecanduan sosmed',
      usage: '.ceksocmed <nama>',
      example: '.ceksocmed Budi',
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
      if (percent >= 90) desc = 'Kecanduan parah! Detox needed! 📱💀'
      else if (percent >= 70) desc = 'Scroll terus tanpa henti~ 📲'
      else if (percent >= 50) desc = 'Normal usage 👍'
      else if (percent >= 30) desc = 'Cukup sehat nih 🌿'
      else desc = 'Digital detox master! 🧘'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kesocmedan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kesocmedan @${mentioned.split('@')[0]} yak? 
    
Tingkat kesocmedan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/ceksocmed", feature)

let handler = (m, ctx) => rbRun("cek/ceksocmed", m, ctx)

handler.command = ['ceksocmed', 'sosmed', 'medsos']
handler.help = ['.ceksocmed <nama>']
handler.tags = ['cek']
handler.description = 'Cek tingkat kecanduan sosmed'
handler.example = '.ceksocmed Budi'

export default handler
