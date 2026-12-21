// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let DATA = JSON.parse(readFileSync(new URL('./data/azurlane/seed.json', import.meta.url), 'utf8'))
  const SRC = 'https://raw.githubusercontent.com/AzurAPI/azurapi-js-setup/master/ships.json'
  const transform = (raw) => (Array.isArray(raw) ? raw : Object.values(raw)).map(s => {
    const nama = (s.names && (s.names.en || s.names.code)) || s.name
    return { nama, kelas: s.hullType || s.type || '-', rarity: s.rarity || '-', faksi: s.nationality || s.faction || '-', kelas_kapal: s.class || '-',
      info: `Kapal ${s.hullType || ''} (${s.rarity || '-'}) dari faksi ${s.nationality || '-'}.` }
  }).filter(s => s.nama)
  let fetchedAt = 0
  const load = async () => {
    if (Date.now() - fetchedAt < 6 * 3600e3) return DATA
    fetchedAt = Date.now() - 5 * 3600e3
    try {
      const r = await fetch(SRC, { signal: AbortSignal.timeout(20000) })
      if (!r.ok) throw new Error(r.status)
      const out = transform(await r.json())
      if (out.length >= 100) { DATA = out; fetchedAt = Date.now() }
    } catch (e) {   }
    return DATA
  }
  const LIST = () => { const n = DATA.map(d => d.nama); return n.length > 60 ? n.slice(0, 60).join(', ') + `, ... dan ${n.length - 60} lainnya` : n.join(', ') }

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      await load()
      const q = String(text || '').trim().toLowerCase()
      if (!q) return m.reply(`*Kapal Azur Lane*\n\nContoh: *${usedPrefix}${command} enterprise*\n\nTersedia (${DATA.length}):\n${LIST()}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`Kapal \"${text}\" tidak ditemukan.`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.slice(0, 30).map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Tipe: ${d.kelas}${d.rarity && d.rarity !== '-' ? `\n• Rarity: ${d.rarity}` : ''}\n• Faksi: ${d.faksi}${d.kelas_kapal && d.kelas_kapal !== '-' ? `\n• Kelas: ${d.kelas_kapal}` : ''}`)
  }
  handler.help = ['azurlane-kapal <nama>']
  handler.tags = ['wiki']
  handler.command = ['azurlane-kapal']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']

  const rbPlugin = oneCommand(_plugin, 'azurlane-kapal')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/azurlane-kapal", feature)

let handler = (m, ctx) => rbRun("wiki/azurlane-kapal", m, ctx)

handler.command = ['azurlane-kapal']
handler.help = ['azurlane-kapal']
handler.tags = ['wiki']

export default handler
