// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import yts from 'yt-search'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _yts = (() => {
  let handler = async (m, { text, conn, usedPrefix, command }) => {
    if (!text) throw `🔎 *YOUTUBE SEARCH*\n\nCari video di YouTube.\n\n*COMMAND:*\n- \`${usedPrefix}yts\` — Cari video di YouTube.\n\n*PENGGUNAAN:*\n\`${usedPrefix}yts <judul>\``

    let search = await yts(text)
    let videos = search.videos.slice(0, 10)

    if (!videos.length) throw 'Video tidak ditemukan.'

    let caption = `*YouTube Search*\n`
    caption += `Query: ${text}\n\n`

    for (let i = 0; i < videos.length; i++) {
      let v = videos[i]
      caption += `*${i + 1}. ${v.title}*\n`
      caption += `⏱ ${v.timestamp} | ${v.views.toLocaleString()}\n`
      caption += `📎 ${v.url}\n\n`
    }

    await conn.sendMessage(m.chat, {
      text: caption,
      contextInfo: {
        externalAdReplyOffOffOff: {
          title: "YouTube Search",
          body: text,
          thumbnailUrl: videos[0].thumbnail,
          sourceUrl: videos[0].url,
          mediaType: 1,
          renderLargerThumbnail: true
        }
      }
    }, { quoted: m })
  }

  handler.help = ['yts', 'youtubesearch']
  handler.tags = ['search']
  handler.command = ['yts']
  handler.limit = true

  const __plugin = wrapClassic(handler)

    return __plugin
  })()

  _yts.tags = ['download']


  const rbPlugin = oneCommand(_yts, 'yts')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/yts", feature)

let handler = (m, ctx) => rbRun("download/yts", m, ctx)

handler.command = ['yts']
handler.help = ['yts']
handler.tags = ['download']

export default handler
