// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/bluearchive/tipe.json', import.meta.url), 'utf8'))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const names = (list) => list.map(d => d.nama).join(', ')
      const find = (list) => {
          const exact = list.filter(d => d.nama.toLowerCase() === q || (d.alias || []).includes(q))
          return exact.length ? exact : list.filter(d => d.nama.toLowerCase().includes(q))
      }
      const all = DATA.daftar
      if (!q) {
          const s = all.filter(d => d.jenis === 'serangan')
          const a = all.filter(d => d.jenis === 'armor')
          return m.reply(`*Tipe Serangan & Armor Blue Archive*\n\n*Serangan*\n${s.map(d => `${d.ikon} ${d.nama} → efektif ke ${d.kuat}`).join('\n')}\n\n*Armor*\n${a.map(d => `${d.ikon} ${d.nama} → lemah ke ${d.lemah}`).join('\n')}\n\n_${DATA.catatan}_\n\nContoh: *${usedPrefix}${command} explosive*`)
      }
      const hits = find(all)
      if (!hits.length) return m.reply(`*Tipe* "${text}" tidak ditemukan.\n\nTersedia:\n${names(all)}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      const judul = d.jenis === 'serangan' ? 'Tipe Serangan' : 'Tipe Armor'
      return m.reply(`${d.ikon} *${d.nama}* (${judul})\n\n• ${d.jenis === 'serangan' ? 'Efektif' : 'Kekuatan'}: ${d.kuat}\n• ${d.jenis === 'serangan' ? 'Lemah' : 'Kelemahan'}: ${d.lemah}\n\n${d.info}`)
  }
  handler.help = ['bluearchive-tipe <nama>']
  handler.tags = ['wiki']
  handler.command = ['bluearchive-tipe']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'bluearchive-tipe')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/bluearchive-tipe", feature)

let handler = (m, ctx) => rbRun("wiki/bluearchive-tipe", m, ctx)

handler.command = ['bluearchive-tipe']
handler.help = ['bluearchive-tipe']
handler.tags = ['wiki']

export default handler
