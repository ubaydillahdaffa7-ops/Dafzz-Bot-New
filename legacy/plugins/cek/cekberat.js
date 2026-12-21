// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'cekberat',
      alias: ['berat', 'weight'],
      category: 'cek',
      description: 'Cek berat badan random',
      usage: '.cekberat <nama>',
      example: '.cekberat Budi',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }

  async function handler(m) {
      const berat = Math.floor(Math.random() * 60) + 40
      const mentioned = m.mentionedJid?.[0] || m.sender
      
      let desc = ''
      if (berat >= 90) {
          desc = 'Big boy/girl! 💪'
      } else if (berat >= 70) {
          desc = 'Berisi dan sehat! 😊'
      } else if (berat >= 55) {
          desc = 'Ideal banget! 👍'
      } else if (berat >= 45) {
          desc = 'Langsing nih~ 🌸'
      } else {
          desc = 'Kurus banget, makan yang banyak! 🍔'
      }
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
    
Berat badan kamu *${berat} kg*
\`\`\`${desc}\`\`\`` : `Kamu ingin ngecek berat badan @${mentioned.split('@')[0]} yak? 
    
Berat badan dia sebesar *${berat} kg*
\`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }

  const rbPlugin = wrapPlugin(pluginConfig, (m, ctx) => handler(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("cek/cekberat", feature)

let handler = (m, ctx) => rbRun("cek/cekberat", m, ctx)

handler.command = ['cekberat', 'berat', 'weight']
handler.help = ['.cekberat <nama>']
handler.tags = ['cek']
handler.description = 'Cek berat badan random'
handler.example = '.cekberat Budi'

export default handler
