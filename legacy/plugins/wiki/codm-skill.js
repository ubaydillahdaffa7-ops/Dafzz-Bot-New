// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/codm/skill.json', import.meta.url), 'utf8'))

  // [key di JSON, label yang tampil]
  const FIELDS = [["tipe", "Tipe"]]

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      const list = DATA.map(d => d.nama).join(', ')
      if (!q) return m.reply(`*Operator Skill CODM*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia:\n${list}`)
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*Operator Skill CODM* "${text}" tidak ditemukan.\n\nTersedia:\n${list}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      const rows = FIELDS
          .filter(([k]) => d[k] !== undefined && d[k] !== '')
          .map(([k, label]) => `• ${label}: ${Array.isArray(d[k]) ? d[k].join(', ') : d[k]}`)
      const body = [rows.join('\n'), d.info].filter(Boolean).join('\n\n')
      return m.reply(`*${d.nama}*\n\n${body}`)
  }
  handler.help = ['codm-skill <nama>']
  handler.tags = ['wiki']
  handler.command = ['codm-skill']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'codm-skill')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/codm-skill", feature)

let handler = (m, ctx) => rbRun("wiki/codm-skill", m, ctx)

handler.command = ['codm-skill']
handler.help = ['codm-skill']
handler.tags = ['wiki']

export default handler
