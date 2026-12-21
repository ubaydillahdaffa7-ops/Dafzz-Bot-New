// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/honkaistarrail/lightcone.json', import.meta.url), 'utf8'))
  const JALUR = [...new Set(DATA.map(d => d.jalur))]

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const bintang = (n) => '★'.repeat(n)
      if (!q) {
          return m.reply(`*Light Cone Honkai: Star Rail*\n\nContoh:\n• *${usedPrefix}${command} in the night*\n• *${usedPrefix}${command} hunt* (daftar per jalur)\n• *${usedPrefix}${command} 5* (daftar per bintang)\n\nJalur: ${JALUR.join(', ')}\nTotal data: ${DATA.length} light cone`)
      }
      const star = q.match(/^([345])\s*(\*|★|bintang|star)?$/)
      if (star) {
          const hits = DATA.filter(d => d.bintang === Number(star[1]))
          if (!hits.length) return m.reply(`Belum ada data light cone ${star[1]}★.`)
          return m.reply(`*Light Cone ${star[1]}★*\n\n${hits.map(d => `• ${d.nama} (${d.jalur})`).join('\n')}`)
      }
      const jalur = JALUR.find(j => j.toLowerCase() === q)
      if (jalur) {
          const hits = DATA.filter(d => d.jalur === jalur)
          return m.reply(`*Light Cone jalur ${jalur}*\n\n${hits.map(d => `• ${d.nama} ${bintang(d.bintang)}`).join('\n')}`)
      }
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`Light Cone "${text}" tidak ditemukan.\n\nCoba cari berdasarkan jalur: ${JALUR.join(', ')}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      return m.reply(`*${d.nama}*\n\n• Rarity: ${bintang(d.bintang)} (${d.bintang}★)\n• Jalur: ${d.jalur}`)
  }
  handler.help = ['honkaistarrail-lightcone <nama/jalur/bintang>']
  handler.tags = ['wiki']
  handler.command = ['honkaistarrail-lightcone']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'honkaistarrail-lightcone')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/honkaistarrail-lightcone", feature)

let handler = (m, ctx) => rbRun("wiki/honkaistarrail-lightcone", m, ctx)

handler.command = ['honkaistarrail-lightcone']
handler.help = ['honkaistarrail-lightcone']
handler.tags = ['wiki']

export default handler
