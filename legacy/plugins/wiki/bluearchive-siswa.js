// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  let DATA = JSON.parse(readFileSync(new URL('./data/bluearchive/siswa.json', import.meta.url), 'utf8'))

  const SRC = 'https://schaledb.com/data/en/students.min.json'
  const peran = { DamageDealer: 'Attacker', Tanker: 'Tank', Supporter: 'Support', Healer: 'Healer', Vehicle: 'T.S.' }
  const atk = { Explosion: 'Explosive', Pierce: 'Penetration', Mystic: 'Mystic', Sonic: 'Sonic' }
  const arm = { LightArmor: 'Light', HeavyArmor: 'Heavy', Unarmed: 'Special', ElasticArmor: 'Elastic', Normal: 'Composite' }
  const transform = (raw) => (Array.isArray(raw) ? raw : Object.values(raw)).map(s => ({
    nama: s.Name, bintang: s.StarGrade, sekolah: s.School, klub: s.Club,
    kelas: s.SquadType === 'Main' ? 'Striker' : 'Special',
    peran: peran[s.TacticRole] || s.TacticRole, posisi: s.Position,
    serangan: atk[s.BulletType] || s.BulletType, armor: arm[s.ArmorType] || s.ArmorType,
    senjata: s.WeaponType, global: Array.isArray(s.IsReleased) ? !!s.IsReleased[1] : null,
    info: `${s.School}, ${s.SquadType === 'Main' ? 'Striker' : 'Special'} ${peran[s.TacticRole] || ''}, serangan ${atk[s.BulletType] || s.BulletType}, armor ${arm[s.ArmorType] || s.ArmorType}.`,
  })).filter(s => s.nama)
  let fetchedAt = 0
  const load = async () => {
    if (Date.now() - fetchedAt < 6 * 3600e3) return DATA
    fetchedAt = Date.now() - 5 * 3600e3
    try {
      const r = await fetch(SRC, { signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw new Error(r.status)
      const out = transform(await r.json())
      if (out.length >= 100) { DATA = out; fetchedAt = Date.now() }
    } catch (e) {   }
    return DATA
  }

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      await load()
      const q = String(text || '').trim().toLowerCase()
      if (!q) {
          return m.reply(`*Siswa Blue Archive*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      }
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Siswa* "${text}" tidak ditemukan.\n\nTersedia:\n${DATA.map(d => d.nama).join(', ')}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      const rows = [['Sekolah', d.sekolah ? d.sekolah + (d.klub ? ' (' + d.klub + ')' : '') : ''], ['Kelas', d.kelas], ['Peran', d.peran], ['Posisi', d.posisi], ['Serangan', d.serangan], ['Armor', d.armor], ['Senjata', d.senjata], ['Server Global', d.global === null || d.global === undefined ? '' : d.global ? 'Sudah rilis' : 'Belum rilis']].filter(([, v]) => v && v !== '-').map(([l, v]) => `• ${l}: ${v}`)
      return m.reply(`*${d.nama}*${d.bintang ? ' ' + '★'.repeat(d.bintang) : ''}\n\n${rows.join('\n')}`)
  }
  handler.help = ['bluearchive-siswa <nama>']
  handler.tags = ['wiki']
  handler.command = ['bluearchive-siswa']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'bluearchive-siswa')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/bluearchive-siswa", feature)

let handler = (m, ctx) => rbRun("wiki/bluearchive-siswa", m, ctx)

handler.command = ['bluearchive-siswa']
handler.help = ['bluearchive-siswa']
handler.tags = ['wiki']

export default handler
