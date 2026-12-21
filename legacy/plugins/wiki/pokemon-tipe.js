// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/pokemon/tipe.json', import.meta.url), 'utf8'))
  const TITLE = "Tipe Pokemon"
  const FIELDS = [["Menyerang kuat ke", "kuat"], ["Menyerang lemah ke", "lemah"], ["Tidak mempan ke", "tak_efek"], ["Lemah terhadap", "lemah_terhadap"], ["Tahan terhadap", "tahan_terhadap"], ["Kebal terhadap", "kebal_terhadap"]]
  const LIST = () => {
    const n = DATA.map(d => d.nama)
    return n.length > 60 ? n.slice(0, 60).join(', ') + `, ... dan ${n.length - 60} lainnya` : n.join(', ')
  }

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      const q = String(text || '').trim().toLowerCase()
      if (!q) {
          return m.reply(`*${TITLE}*\n\nContoh: *${usedPrefix}${command} ${DATA[0].nama.toLowerCase()}*\n\nTersedia (${DATA.length}):\n${LIST()}`)
      }
      const exact = DATA.filter(d => d.nama.toLowerCase() === q)
      const hits = exact.length ? exact : DATA.filter(d => d.nama.toLowerCase().includes(q))
      if (!hits.length) return m.reply(`*${TITLE}* \"${text}\" tidak ditemukan.\n\nTersedia (${DATA.length}):\n${LIST()}`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil, pilih salah satu:\n${hits.slice(0, 30).map(d => '• ' + d.nama).join('\n')}`)
      const d = hits[0]
      const rows = FIELDS.filter(([, k]) => d[k] !== undefined && d[k] !== null && d[k] !== '').map(([l, k]) => `• ${l}: ${d[k]}`)
      return m.reply(`*${d.nama}*${rows.length ? '\n\n' + rows.join('\n') : ''}\n\n${d.info || ''}`.trim())
  }
  handler.help = ['pokemon-tipe <nama>']
  handler.tags = ['wiki']
  handler.command = ['pokemon-tipe']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'pokemon-tipe')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/pokemon-tipe", feature)

let handler = (m, ctx) => rbRun("wiki/pokemon-tipe", m, ctx)

handler.command = ['pokemon-tipe']
handler.help = ['pokemon-tipe']
handler.tags = ['wiki']

export default handler
