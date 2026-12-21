// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { config, te, wrapPlugin, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _bratcewek = (() => {
  const pluginConfig = {
      name: 'bratcewek',
      alias: [],
      category: 'sticker',
      description: 'Membuat sticker brat',
      usage: '.bratcewek <text>',
      example: '.bratcewek Hai semua',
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
          return m.reply(`🖼️ *BRAT CEWEK*\n\nSticker brat bergaya cewek.\n\n*COMMAND:*\n- \`${m.prefix}bratcewek\` — Sticker brat bergaya cewek.\n\n*PENGGUNAAN:*\n\`${m.prefix}bratcewek <teks>\``)
      }

      m.react('🕕')

      try {
          const url = `https://api.deline.web.id/maker/cewekbrat?text=${encodeURIComponent(text)}`
          await sock.sendImageAsSticker(m.chat, url, m, {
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

  _bratcewek.tags = ['sticker']

  _bratcewek.limit = true

  const rbPlugin = oneCommand(_bratcewek, 'bratcewek')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("sticker/bratcewek", feature)

let handler = (m, ctx) => rbRun("sticker/bratcewek", m, ctx)

handler.command = ['bratcewek']
handler.help = ['bratcewek']
handler.tags = ['sticker']
handler.description = 'Sticker brat cewek'
handler.example = '.bratcewek Hai semua'
handler.limit = true

export default handler
