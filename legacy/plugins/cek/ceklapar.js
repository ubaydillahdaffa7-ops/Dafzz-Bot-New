// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'ceklapar',
      alias: ['lapar', 'hungry'],
      category: 'cek',
      description: 'Cek tingkat kelaparan kamu',
      usage: '.ceklapar <nama>',
      example: '.ceklapar Budi',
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
      if (percent >= 90) desc = 'LAPARRR! Makan sekarang! 🍔🍕🍜'
      else if (percent >= 70) desc = 'Perut keroncongan~ 😋'
      else if (percent >= 50) desc = 'Bisa lah ngemil 🍿'
      else if (percent >= 30) desc = 'Masih kenyang 😊'
      else desc = 'Kekenyangan! 🤰'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Tingkat kelaparan kamu *${percent}%*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kelaparan @${mentioned.split('@')[0]} yak? 
    
Tingkat kelaparan dia sebesar *${percent}%*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/ceklapar", feature)

let handler = (m, ctx) => rbRun("cek/ceklapar", m, ctx)

handler.command = ['ceklapar', 'lapar', 'hungry']
handler.help = ['.ceklapar <nama>']
handler.tags = ['cek']
handler.description = 'Cek tingkat kelaparan kamu'
handler.example = '.ceklapar Budi'

export default handler
