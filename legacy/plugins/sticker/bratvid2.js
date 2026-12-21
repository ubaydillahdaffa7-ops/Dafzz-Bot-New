// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { config, te, wrapPlugin, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _bratvid2 = (() => {
  const pluginConfig = {
      name: 'bratvid2',
      alias: [],
      category: 'sticker',
      description: 'Generate brat video v2',
      usage: '.bratvid2 <text>',
      example: '.bratvid2 hello world',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock }) {
      const text = m.args.join(' ')

      if (!text) {
          return m.reply(`🎬 *BRAT VIDEO V2*\n\nSticker brat video versi 2.\n\n*COMMAND:*\n- \`${m.prefix}bratvid2\` — Sticker brat video versi 2.\n\n*PENGGUNAAN:*\n\`${m.prefix}bratvid2 <teks>\``)
      }

      m.react('🕕')

      try {
          const url = `https://api-faa.my.id/faa/bratvid?text=${encodeURIComponent(text)}`
          await sock.sendVideoAsSticker(m.chat, url, m, {
              packname: config.sticker.packname,
              author: config.sticker.author
          })
          m.react('✅')
      } catch (error) {
          m.react('☢')
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }

  const __plugin = wrapPlugin(pluginConfig, handler)

    return __plugin
  })()

  _bratvid2.tags = ['sticker']

  _bratvid2.limit = true

  const rbPlugin = oneCommand(_bratvid2, 'bratvid2')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("sticker/bratvid2", feature)

let handler = (m, ctx) => rbRun("sticker/bratvid2", m, ctx)

handler.command = ['bratvid2']
handler.help = ['bratvid2']
handler.tags = ['sticker']
handler.description = 'Generate brat video v2'
handler.example = '.bratvid2 hello world'
handler.limit = true

export default handler
