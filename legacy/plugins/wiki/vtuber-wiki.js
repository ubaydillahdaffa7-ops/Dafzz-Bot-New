// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const HEADERS = { 'User-Agent': 'DAFZZ BOT/1.0 (WhatsApp bot; wiki plugin)', Accept: 'application/json' }
  const getJson = async (url) => {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json()
  }

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command, conn }) => {
      const q = String(text || '').trim()
      if (!q) return m.reply(`*Wiki VTuber*\n\nContoh: *${usedPrefix}${command} Gawr Gura*\n\nSumber: Wikipedia (bahasa Inggris)`)
      try {
          const cari = await getJson(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q + ' VTuber')}&srlimit=5&format=json&origin=*`)
          const hasil = cari?.query?.search || []
          if (!hasil.length) return m.reply(`VTuber "${q}" tidak ditemukan.`)
          const top = hasil[0]
          const ringkas = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(top.title.replace(/ /g, '_'))}`)
          const extract = String(ringkas.extract || '').trim().slice(0, 900)
          const lain = hasil.slice(1).map(h => `• ${h.title}`).join('\n')
          const caption =
              `*${ringkas.title || top.title}*\n` +
              (ringkas.description ? `_${ringkas.description}_\n` : '') +
              (extract ? `\n${extract}${String(ringkas.extract || '').length > 900 ? '...' : ''}\n` : '') +
              (ringkas.content_urls?.desktop?.page ? `\n${ringkas.content_urls.desktop.page}` : '') +
              (lain ? `\n\n*Hasil lain:*\n${lain}` : '')
          const foto = ringkas.thumbnail?.source
          if (foto) {
              try {
                  return await conn.sendMessage(m.chat, { image: { url: foto }, caption }, { quoted: m })
              } catch {}
          }
          return m.reply(caption)
      } catch (e) {
          return m.reply(`Gagal mengambil data VTuber: ${e?.message || e}`)
      }
  }
  handler.help = ['vtuber-wiki <nama>']
  handler.tags = ['wiki']
  handler.command = ['vtuber-wiki']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'vtuber-wiki')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/vtuber-wiki", feature)

let handler = (m, ctx) => rbRun("wiki/vtuber-wiki", m, ctx)

handler.command = ['vtuber-wiki']
handler.help = ['vtuber-wiki']
handler.tags = ['wiki']

export default handler
