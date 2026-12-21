// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapPlugin } from '../../lib/dinomd-shim.mjs'


import fetch from 'node-fetch'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
    name: "animelatest",
    alias: [],
    category: "anime",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };

  async function run(m, { sock }) {
      const conn = sock;
    try {
      const res = await fetch('https://api.sansekai.my.id/api/anime/latest')
      const data = await res.json()

      if (!data.length) throw 'Anime tidak ditemukan.'

      let teks = `🎌 *ANIME TERBARU*\n\n`

      data.forEach((anime, i) => {
        teks += `*${i + 1}. ${anime.judul}*\n`
        teks += `📺 Episode : ${anime.lastch}\n`
        teks += `🕒 Update  : ${anime.lastup}\n`
        teks += `🔗 Link    : https://sansekai.my.id/anime/${anime.url}\n\n`
      })

      await conn.sendFile(
        m.chat,
        data[0].cover,
        'anime.jpg',
        teks,
        m
      )

    } catch (e) {
      m.reply('❌ Gagal mengambil data anime terbaru')
    }
  }

  const handler = wrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

  handler.limit = true

  handler.native = true
  return handler
}

rbRegister("anime/latest", feature)

let handler = (m, ctx) => rbRun("anime/latest", m, ctx)

handler.command = ['animelatest']
handler.help = ['animelatest']
handler.tags = ['anime']
handler.example = ''
handler.limit = true

export default handler
