// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const QUERY = `query ($search: String) {
    Character(search: $search) {
      id
      name { full native }
      image { large }
      gender
      age
      dateOfBirth { month day }
      description(asHtml: false)
      favourites
      siteUrl
      media(perPage: 5, sort: POPULARITY_DESC) { nodes { type title { romaji } } }
    }
  }`

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command, conn }) => {
      const q = String(text || '').trim()
      if (!q) return m.reply(`*Wiki Karakter Anime/Manga*\n\nContoh: *${usedPrefix}${command} Frieren*\n\nSumber: AniList`)
      try {
          const res = await fetch('https://graphql.anilist.co', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ query: QUERY, variables: { search: q } }),
              signal: AbortSignal.timeout(15000)
          })
          const json = await res.json().catch(() => null)
          const c = json?.data?.Character
          if (!c) return m.reply(`Karakter "${q}" tidak ditemukan.`)
          const bersih = (s) => String(s || '')
              .replace(/~!.*?!~/gs, '')
              .replace(/<br\s*\/?>/gi, '\n')
              .replace(/<[^>]*>/g, '')
              .replace(/[_*]{2,}/g, '')
              .replace(/\n{3,}/g, '\n\n')
              .trim()
          const lahir = c.dateOfBirth?.day && c.dateOfBirth?.month ? `${c.dateOfBirth.day}/${c.dateOfBirth.month}` : null
          const karya = (c.media?.nodes || []).map(n => `${n.title?.romaji} (${n.type === 'MANGA' ? 'Manga' : 'Anime'})`).filter(Boolean)
          const desc = bersih(c.description).slice(0, 600)
          const caption =
              `*${c.name.full}*${c.name.native ? ` (${c.name.native})` : ''}\n\n` +
              (c.gender ? `• Gender: ${c.gender}\n` : '') +
              (c.age ? `• Usia: ${c.age}\n` : '') +
              (lahir ? `• Ulang tahun: ${lahir}\n` : '') +
              `• Favorit: ${Number(c.favourites || 0).toLocaleString('id-ID')}\n` +
              (karya.length ? `• Muncul di: ${karya.join(', ')}\n` : '') +
              (desc ? `\n${desc}${bersih(c.description).length > 600 ? '...' : ''}\n` : '') +
              `\n${c.siteUrl}`
          if (c.image?.large) {
              try {
                  return await conn.sendMessage(m.chat, { image: { url: c.image.large }, caption }, { quoted: m })
              } catch {}
          }
          return m.reply(caption)
      } catch (e) {
          return m.reply(`Gagal mengambil data karakter: ${e?.message || e}`)
      }
  }
  handler.help = ['anime-karakter-wiki <nama karakter>']
  handler.tags = ['wiki']
  handler.command = ['anime-karakter-wiki']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'anime-karakter-wiki')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/anime-karakter-wiki", feature)

let handler = (m, ctx) => rbRun("wiki/anime-karakter-wiki", m, ctx)

handler.command = ['anime-karakter-wiki']
handler.help = ['anime-karakter-wiki']
handler.tags = ['wiki']

export default handler
