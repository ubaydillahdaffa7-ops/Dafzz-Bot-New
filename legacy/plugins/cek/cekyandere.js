// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'cekyandere',
      alias: ['yandere'],
      category: 'cek',
      description: 'Cek tingkat yandere kamu',
      usage: '.cekyandere <nama>',
      example: '.cekyandere Budi',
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
      if (percent >= 90) desc = 'Kamu milikku selamanya~ 🔪💕'
      else if (percent >= 70) desc = 'Jangan dekati dia ya... 👁️'
      else if (percent >= 50) desc = 'Overprotective sedikit~ 🫂'
      else if (percent >= 30) desc = 'Agak posesif 😅'
      else desc = 'Normal kok, santai~ 😊'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat keyanderean kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat keyanderean @${mentioned.split('@')[0]} yak? 
    
Tingkat keyanderean dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/cekyandere", feature)

let handler = (m, ctx) => rbRun("cek/cekyandere", m, ctx)

handler.command = ['cekyandere', 'yandere']
handler.help = ['.cekyandere <nama>']
handler.tags = ['cek']
handler.description = 'Cek tingkat yandere kamu'
handler.example = '.cekyandere Budi'

export default handler
