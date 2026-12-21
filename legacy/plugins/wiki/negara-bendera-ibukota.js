// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const DATA = JSON.parse(readFileSync(new URL('./data/umum/negara.json', import.meta.url), 'utf8'))
  const BENUA = [...new Set(DATA.map(d => d.benua))]
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  const bendera = (kode) => String.fromCodePoint(...[...kode.toUpperCase()].map(c => 127397 + c.charCodeAt(0)))
  const namaInggris = (kode) => {
      try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(kode) || '' } catch { return '' }
  }
  const ENG = new Map(DATA.map(d => [d.kode, norm(namaInggris(d.kode))]))

  const _plugin = (() => {
  const handler = async (m, { text, usedPrefix, command, conn }) => {
      const q = norm(text)
      if (!q) {
          return m.reply(`*Negara, Bendera & Ibu Kota*\n\nContoh:\n• *${usedPrefix}${command} jepang*\n• *${usedPrefix}${command} tokyo* (cari lewat ibu kota)\n• *${usedPrefix}${command} id* (kode negara)\n• *${usedPrefix}${command} benua asia*\n• *${usedPrefix}${command} acak*\n\nTotal data: ${DATA.length} negara\nBenua: ${BENUA.join(', ')}`)
      }
      const detail = async (d) => {
          const caption = `${bendera(d.kode)} *${d.nama}*\n\n• Kode: ${d.kode}\n• Ibu kota: ${d.ibukota}\n• Benua: ${d.benua}`
          try {
              await conn.sendMessage(m.chat, { image: { url: `https://flagcdn.com/w640/${d.kode.toLowerCase()}.png` }, caption }, { quoted: m })
          } catch {
              await m.reply(caption)
          }
      }
      if (q === 'acak' || q === 'random') return detail(DATA[Math.floor(Math.random() * DATA.length)])
      const benua = q.match(/^benua (.+)$/)
      if (benua) {
          const b = BENUA.find(x => norm(x) === benua[1])
          if (!b) return m.reply(`Benua tidak dikenal.\n\nPilihan: ${BENUA.join(', ')}`)
          const hits = DATA.filter(d => d.benua === b)
          return m.reply(`*Negara di ${b}* (${hits.length})\n\n${hits.map(d => `${bendera(d.kode)} ${d.nama} — ${d.ibukota}`).join('\n')}`)
      }
      let hits = DATA.filter(d => norm(d.nama) === q || d.kode.toLowerCase() === q || ENG.get(d.kode) === q || norm(d.ibukota) === q)
      if (!hits.length) hits = DATA.filter(d => norm(d.nama).includes(q) || norm(d.ibukota).includes(q) || (ENG.get(d.kode) || '').includes(q))
      if (!hits.length) return m.reply(`Negara "${text}" tidak ditemukan.`)
      if (hits.length > 1) return m.reply(`Ada beberapa hasil:\n${hits.slice(0, 20).map(d => `${bendera(d.kode)} ${d.nama} — ${d.ibukota}`).join('\n')}`)
      return detail(hits[0])
  }
  handler.help = ['negara-bendera-ibukota <negara/ibu kota/kode>']
  handler.tags = ['wiki']
  handler.command = ['negara-bendera-ibukota']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']


  const rbPlugin = oneCommand(_plugin, 'negara-bendera-ibukota')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/negara-bendera-ibukota", feature)

let handler = (m, ctx) => rbRun("wiki/negara-bendera-ibukota", m, ctx)

handler.command = ['negara-bendera-ibukota']
handler.help = ['negara-bendera-ibukota']
handler.tags = ['wiki']

export default handler
