// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { te, wrapPlugin, oneCommand } from '../../lib/dinomd-shim.mjs'
import { snackvideo } from 'btch-downloader'

const feature = async ({ rbG, rbLib }) => {
  const _snackvideodl = (() => {
  const pluginConfig = {
      name: 'snackvideodl',
      alias: [],
      category: 'download',
      description: 'Download video SnackVideo',
      usage: '.snackvideodl <url>',
      example: '.snackvideodl https://www.snackvideo.com/@xxx/video/xxx',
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
              `🎬 *SNACKVIDEO*\n\nDownload video SnackVideo.\n\n*COMMAND:*\n- \`${m.prefix}snackvideodl\` — Download video SnackVideo.\n\n*PENGGUNAAN:*\n\`${m.prefix}snackvideodl <url>\``
          )
      }

      if (!url.match(/snackvideo\.com/i)) {
          return m.reply(`❌ URL tidak valid. Gunakan link SnackVideo.`)
      }

      await m.react('🕕')

      try {
          const data = await snackvideo(url)

          if (!data?.status || !data?.result?.videoUrl) {
              return m.reply(`❌ Gagal mengambil video. Coba link lain.`)
          }

          const result = data.result

          await sock.sendMedia(m.chat, result.videoUrl, null, m, {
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

  _snackvideodl.tags = ['download']

  _snackvideodl.limit = true

  const rbPlugin = oneCommand(_snackvideodl, 'snackvideodl')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/snackvideodl", feature)

let handler = (m, ctx) => rbRun("download/snackvideodl", m, ctx)

handler.command = ['snackvideodl']
handler.help = ['snackvideodl']
handler.tags = ['download']
handler.description = 'Download video SnackVideo'
handler.example = '.snackvideodl https://www.snackvideo.com/@xxx/video/xxx'
handler.limit = true

export default handler
