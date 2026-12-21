// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import axios from 'axios'
import * as cheerio from 'cheerio'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const _instatiktok = (() => {

  let handler = async (m, { conn, args, usedPrefix, command }) => {
    if (args.length < 2) return m.reply(`📥 *DOWNLOADER INSTAGRAM / TIKTOK / FACEBOOK*\n\nDownload media dari Instagram, TikTok, atau Facebook.\n\n*COMMAND:*\n- \`${usedPrefix}dlit\` — Download via instatiktok.\n\n*PENGGUNAAN:*\n\`${usedPrefix}dlit <instagram|tiktok|facebook> <url>\``)

    const platform = args[0].toLowerCase()
    const inputUrl = args[1]

    if (!['instagram', 'tiktok', 'facebook'].includes(platform))
      return m.reply('Platform tidak valid! Gunakan: instagram, tiktok, atau facebook')

    const SITE_URL = 'https://instatiktok.com/'
    const form = new URLSearchParams()
    form.append('url', inputUrl)
    form.append('platform', platform)
    form.append('siteurl', SITE_URL)

    try {
      const res = await axios.post(`${SITE_URL}api`, form.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Origin': SITE_URL,
          'Referer': SITE_URL,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'X-Requested-With': 'XMLHttpRequest'
        }
      })

      const html = res?.data?.html
      if (!html || res?.data?.status !== 'success') throw 'Gagal ambil data'

      const $ = cheerio.load(html)
      const links = []

      $('a.btn[href^="http"]').each((_, el) => {
        const link = $(el).attr('href')
        if (link && !links.includes(link)) links.push(link)
      })

      if (links.length === 0) throw 'Link download tidak ditemukan'

      let download
      if (platform === 'instagram') {
        download = links
      } else if (platform === 'tiktok') {
        download = links.find(link => /hdplay/.test(link)) || links[0]
      } else if (platform === 'facebook') {
        download = links.at(-1)
      }

      if (Array.isArray(download)) {
        for (let link of download) {
          await conn.sendFile(m.chat, link, 'media.mp4', `✅ Hasil download dari ${platform}`, m)
        }
      } else {
        await conn.sendFile(m.chat, download, 'media.mp4', `✅ Berhasil download dari ${platform}`, m)
      }
    } catch (e) {
      m.reply(`❌ Gagal: ${e.message || e}`)
    }
  }

  handler.help = ['dlit <platform> <url>']
  handler.tags = ['download']
  handler.command = ['dlit']
  handler.limit = true

  const __plugin = wrapClassic(handler)

    return __plugin
  })()

  _instatiktok.tags = ['download']


  const rbPlugin = oneCommand(_instatiktok, 'dlit')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("download/dlit", feature)

let handler = (m, ctx) => rbRun("download/dlit", m, ctx)

handler.command = ['dlit']
handler.help = ['dlit']
handler.tags = ['download']

export default handler
