// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { te, wrapPlugin, oneCommand } from '../../lib/dinomd-shim.mjs'
import { cocofun } from 'btch-downloader'

const feature = async ({ rbG, rbLib }) => {
  const _cocofundl = (() => {
  const pluginConfig = {
      name: 'cocofundl',
      alias: [],
      category: 'download',
      description: 'Download video CocoFun',
      usage: '.cocofundl <url>',
      example: '.cocofundl https://www.cocofun.com/share/post/xxx',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock }) {
      const url = m.text?.trim()

      if (!url) {
          return m.reply(
              `🎬 *COCOFUN*\n\nDownload video CocoFun.\n\n*COMMAND:*\n- \`${m.prefix}cocofundl\` — Download video CocoFun.\n\n*PENGGUNAAN:*\n\`${m.prefix}cocofundl <url>\``
          )
      }

      if (!url.match(/cocofun\.com/i)) {
          return m.reply(`❌ URL tidak valid. Gunakan link CocoFun.`)
      }

      await m.react('🕕')

      try {
          const data = await cocofun(url)

          if (!data?.status || !data?.result) {
              return m.reply(`❌ Gagal mengambil video. Coba link lain.`)
          }

          const result = data.result
          const videoUrl = result.no_watermark || result.watermark

          if (!videoUrl) {
              return m.reply(`❌ Video tidak ditemukan.`)
          }

          await sock.sendMedia(m.chat, videoUrl, null, m, {
              type: 'video',
              contextInfo: {
                  forwardingScore: 99,
                  isForwarded: true
              }
          })
      } catch (err) {
          return m.reply(te(m.prefix, m.command, m.pushName))
      }
  }

  const __plugin = wrapPlugin(pluginConfig, handler)

    return __plugin
  })()

  _cocofundl.tags = ['download']

  _cocofundl.limit = true

  const rbPlugin = oneCommand(_cocofundl, 'cocofundl')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/cocofundl", feature)

let handler = (m, ctx) => rbRun("download/cocofundl", m, ctx)

handler.command = ['cocofundl']
handler.help = ['cocofundl']
handler.tags = ['download']
handler.description = 'Download video CocoFun'
handler.example = '.cocofundl https://www.cocofun.com/share/post/xxx'
handler.limit = true

export default handler
