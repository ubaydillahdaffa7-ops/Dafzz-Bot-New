// ═══════════════════════════════════════════════════════════
//  lib/style.js • satu-satunya sumber "style DAFZZ BOT"
//
//  Gaya diambil dari sc lama (frame hexagon + small caps), dikombinasi
//  dengan tebal, miring, monospace, kutipan, dan simbol ikon:
//
//    `⌜ ᴊᴜᴅᴜʟ ⌟`                       ← judul (monospace + sudut)
//    > ◦ ᴋᴜɴᴄɪ : *nilai*                ← baris data (kutipan)
//    ╭┈┈⬡「 *ɪɴꜰᴏ* 」                   ← blok berframe
//    ┃ ✧ ᴋᴜɴᴄɪ : nilai
//    ╰┈┈┈┈┈┈┈┈⬡
//    々 _catatan kecil_                 ← footer
//
//  Tidak ada emoji. Semua ikon berupa simbol teks.
// ═══════════════════════════════════════════════════════════
import { AsyncLocalStorage } from 'async_hooks'
import { smallCaps } from './myfunc.js'

/** Aktif saat plugin sc lama (dinoMd) berjalan → teks keluarannya dirapikan ke gaya DAFZZ BOT */
export const styleScope = new AsyncLocalStorage()

export const LINE = '┈┈┈┈┈┈┈┈⬡'

/** Judul: `⌜ ᴊᴜᴅᴜʟ ⌟` (+ baris sub opsional). Parameter icon diabaikan (tanpa emoji). */
export const head = (icon, title, sub = '') => {
  const t = title === undefined ? icon : title
  const s = title === undefined ? '' : sub
  return ['`⌜ ' + smallCaps(t) + ' ⌟`', s ? `> _${s}_` : ''].filter(Boolean).join('\n')
}

/** Blok info berframe. lines: array string (otomatis diberi `┃ ✧ `) */
export const box = (title, lines) => [`╭┈┈⬡「 *${smallCaps(title)}* 」`, ...lines.map((l) => `┃ ✧ ${l}`), `╰${LINE}`].join('\n')

/** Satu baris data: `> ◦ ᴋᴜɴᴄɪ : nilai` */
export const kv = (key, value) => `> ◦ ${smallCaps(key)} : ${value}`

/** Footer kecil */
export const foot = (text) => `々 _${text}_`

export const hasFrame = (text) => /^[╭┌]/m.test(text)

// Teks keluaran plugin lama (V15) sudah bergaya sama dengan DAFZZ BOT,
// jadi tidak diubah lagi. Fungsi dipertahankan agar kompatibel.
export const restyle = (text) => text
export const restyleContent = (content) => content

const KV_LINE = /^\s*(?:[•◦▸▪\-]\s*)?[*_]*([A-Za-zÀ-ÿ][^:*_\n]{1,24}?)[*_]*\s*[:：]\s*[*_]*(\S.*)$/
/** Rapikan teks plugin sc lama: baris "Kunci: nilai" → `> ◦ ᴋᴜɴᴄɪ : nilai`, judul → `⌜ ᴊᴜᴅᴜʟ ⌟` */
export function vxStyle(text) {
  if (typeof text !== 'string' || text.length < 12 || text.length > 3500) return text
  if (hasFrame(text) || text.includes('⌜') || text.includes('```')) return text
  let kv = 0
  const lines = text.split('\n').map((l) => {
    const m = l.match(KV_LINE)
    if (m && !/^(https?|ftp)$/i.test(m[1].trim()) && !/^> /.test(l)) {
      kv++
      return `> ◦ ${smallCaps(m[1].trim())} : ${m[2].trim()}`
    }
    return l
  })
  if (kv < 2) return text
  const i = lines.findIndex((l) => l.trim())
  const first = lines[i]
  if (i === 0 && first && !first.startsWith('> ') && first.length <= 50) {
    const t = first.replace(/[*_`~]/g, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}!?)]+$/gu, '').trim()
    if (t) lines[i] = '`⌜ ' + smallCaps(t) + ' ⌟`'
  }
  return lines.join('\n')
}
export function vxStyleContent(c) {
  if (!c || typeof c !== 'object' || Buffer.isBuffer(c)) return c
  const o = { ...c }
  for (const k of ['text', 'caption']) if (typeof o[k] === 'string') o[k] = vxStyle(o[k])
  return o
}
