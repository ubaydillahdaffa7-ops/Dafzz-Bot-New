// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let DATA = JSON.parse(readFileSync(new URL('./data/arknights/operator.json', import.meta.url), 'utf8'))

  const SRC = 'https://raw.githubusercontent.com/Kengxxiao/ArknightsGameData_YoStar/main/en_US/gamedata/excel/character_table.json'
  const prof = { PIONEER: 'Vanguard', WARRIOR: 'Guard', TANK: 'Defender', SNIPER: 'Sniper', CASTER: 'Caster', MEDIC: 'Medic', SUPPORT: 'Supporter', SPECIAL: 'Specialist' }
  const transform = (raw) => Object.entries(raw)
    .filter(([id, c]) => id.startsWith('char_') && prof[c.profession] && !c.isNotObtainable)
    .map(([id, c]) => {
      const r = typeof c.rarity === 'number' ? c.rarity : Number(String(c.rarity).replace('TIER_', ''))
      return { nama: c.name, bintang: r, kelas: prof[c.profession], faksi: c.nationId || c.groupId || c.teamId || '-',
        info: `Operator ${prof[c.profession]} bintang ${r}, posisi ${c.position === 'RANGED' ? 'jarak jauh' : 'jarak dekat'}.` }
    })
  let fetchedAt = 0
  const load = async () => {
    if (Date.now() - fetchedAt < 6 * 3600e3) return DATA
    fetchedAt = Date.now() - 5 * 3600e3
    try {
      const r = await fetch(SRC, { signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw new Error(r.status)
      const out = transform(await r.json())
      if (out.length >= 150) { DATA = out; fetchedAt = Date.now() }
    } catch (e) {   }
    return DATA
  }

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      await load()
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Operator Arknights*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Operator* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Bintang: ${d.bintang}★\n• Kelas: ${d.kelas}\n• Faksi: ${d.faksi}\n\n${d.info}`)
  }
  handler.help = ['arknights-operator <nama>']
  handler.tags = ['wiki']
  handler.command = ['arknights-operator']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'arknights-operator')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/arknights-operator", feature)

let handler = (m, ctx) => rbRun("wiki/arknights-operator", m, ctx)

handler.command = ['arknights-operator']
handler.help = ['arknights-operator']
handler.tags = ['wiki']

export default handler
