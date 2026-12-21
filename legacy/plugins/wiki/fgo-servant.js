// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let DATA = JSON.parse(readFileSync(new URL('./data/fgo/servant.json', import.meta.url), 'utf8'))

  const SRC = 'https://api.atlasacademy.io/export/NA/basic_servant.json'
  const kelas = { saber: 'Saber', archer: 'Archer', lancer: 'Lancer', rider: 'Rider', caster: 'Caster', assassin: 'Assassin', berserker: 'Berserker', ruler: 'Ruler', avenger: 'Avenger', moonCancer: 'Moon Cancer', alterEgo: 'Alter Ego', foreigner: 'Foreigner', pretender: 'Pretender', shielder: 'Shielder', beast: 'Beast' }
  const transform = (raw) => raw.filter(s => s.type === 'normal' || s.type === 'heroine').map(s => ({
    no: s.collectionNo, nama: s.name, bintang: s.rarity, kelas: kelas[s.className] || s.className, atribut: s.attribute,
    info: `Servant ${kelas[s.className] || s.className} bintang ${s.rarity}, atribut ${s.attribute}.`,
  })).sort((a, b) => a.no - b.no)
  let fetchedAt = 0
  const load = async () => {
    if (Date.now() - fetchedAt < 6 * 3600e3) return DATA
    fetchedAt = Date.now() - 5 * 3600e3
    try {
      const r = await fetch(SRC, { signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw new Error(r.status)
      const out = transform(await r.json())
      if (out.length >= 200) { DATA = out; fetchedAt = Date.now() }
    } catch (e) {   }
    return DATA
  }

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      await load()
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Servant Fate/Grand Order*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Servant* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Bintang: ${d.bintang}★\n• Kelas: ${d.kelas}\n\n${d.info}`)
  }
  handler.help = ['fgo-servant <nama>']
  handler.tags = ['wiki']
  handler.command = ['fgo-servant']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'fgo-servant')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/fgo-servant", feature)

let handler = (m, ctx) => rbRun("wiki/fgo-servant", m, ctx)

handler.command = ['fgo-servant']
handler.help = ['fgo-servant']
handler.tags = ['wiki']

export default handler
