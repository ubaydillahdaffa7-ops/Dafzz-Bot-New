// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/fireemblem/karakter.json', import.meta.url), 'utf8'))

  // [key di JSON, label yang tampil]
  const FIELDS = [["game", "Game"], ["peran", "Peran"]]

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Karakter Fire Emblem*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Karakter Fire Emblem* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      const rows = FIELDS
          .filter(([k]) => d[k] !== undefined && d[k] !== '')
          .map(([k, label]) => `• ${label}: ${Array.isArray(d[k]) ? d[k].join(', ') : d[k]}`)
      const body = [rows.join('\n'), d.info].filter(Boolean).join('\n\n')
      return m.reply(`*${d.nama}*\n\n${body}`)
  }
  handler.help = ['fireemblem-karakter <nama>']
  handler.tags = ['wiki']
  handler.command = ['fireemblem-karakter']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'fireemblem-karakter')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/fireemblem-karakter", feature)

let handler = (m, ctx) => rbRun("wiki/fireemblem-karakter", m, ctx)

handler.command = ['fireemblem-karakter']
handler.help = ['fireemblem-karakter']
handler.tags = ['wiki']

export default handler
