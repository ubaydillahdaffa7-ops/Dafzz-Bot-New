// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import { readFileSync } from 'fs'
import { wrapClassic, oneCommand } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const SEED = JSON.parse(readFileSync(new URL('./data/pokemon/seed.json', import.meta.url), 'utf8'))
  const cache = new Map()
  const cap = s => String(s).replace(/(^|-)([a-z])/g, (_, a, b) => (a ? ' ' : '') + b.toUpperCase())
  const STAT = { hp: 'HP', attack: 'Attack', defense: 'Defense', 'special-attack': 'Sp. Atk', 'special-defense': 'Sp. Def', speed: 'Speed' }

  const fetchPokemon = async (q) => {
    const key = q.toLowerCase().replace(/\s+/g, '-')
    if (cache.has(key) && Date.now() - cache.get(key).t < 6 * 3600e3) return cache.get(key).v
    const r = await fetch('https://pokeapi.co/api/v2/pokemon/' + encodeURIComponent(key), { signal: AbortSignal.timeout(15000) })
    if (r.status === 404) return null
    if (!r.ok) throw new Error(r.status)
    const j = await r.json()
    const v = {
      nama: cap(j.name), no: j.id,
      tipe: j.types.map(t => cap(t.type.name)).join(' / '),
      tinggi: (j.height / 10).toFixed(1) + ' m', berat: (j.weight / 10).toFixed(1) + ' kg',
      ability: j.abilities.map(a => cap(a.ability.name) + (a.is_hidden ? ' (hidden)' : '')).join(', '),
      stat: j.stats.map(s => `${STAT[s.stat.name] || s.stat.name}: ${s.base_stat}`).join('\n  '),
      total: j.stats.reduce((a, s) => a + s.base_stat, 0),
    }
    cache.set(key, { t: Date.now(), v })
    return v
  }

  const _plugin = (() => {
  const handler = async (m, { conn, text, usedPrefix, command }) => {
      const q = String(text || '').trim()
      if (!q) return m.reply(`*Pokedex*\n\nContoh: *${usedPrefix}${command} pikachu* atau *${usedPrefix}${command} 25*\n\nData diambil dari PokeAPI, jadi semua Pokemon bisa dicari.`)
      try {
        const v = await fetchPokemon(q)
        if (!v) return m.reply(`Pokemon \"${q}\" tidak ditemukan. Gunakan nama bahasa Inggris atau nomor Pokedex.`)
        return m.reply(`*${v.nama}* (#${v.no})\n\n• Tipe: ${v.tipe}\n• Tinggi: ${v.tinggi}\n• Berat: ${v.berat}\n• Ability: ${v.ability}\n• Base stat (total ${v.total}):\n  ${v.stat}`)
      } catch (e) {
        const lc = q.toLowerCase()
        const hit = SEED.find(s => s.nama.toLowerCase() === lc || String(s.no) === lc)
        if (hit) return m.reply(`*${hit.nama}* (#${hit.no})\n\n• Tipe: ${hit.tipe}\n\n(PokeAPI sedang tidak bisa dihubungi, ini data cadangan terbatas.)`)
        return m.reply('PokeAPI sedang tidak bisa dihubungi. Coba lagi nanti.')
      }
  }
  handler.help = ['pokemon <nama/nomor>']
  handler.tags = ['wiki']
  handler.command = ['pokemon']
  handler.register = true
  handler.limit = true
  return wrapClassic(handler)
  })()

  _plugin.tags = ['wiki']

  const rbPlugin = oneCommand(_plugin, 'pokemon')
  rbPlugin.native = true
  return rbPlugin
}

rbRegister("wiki/pokemon", feature)

let handler = (m, ctx) => rbRun("wiki/pokemon", m, ctx)

handler.command = ['pokemon']
handler.help = ['pokemon']
handler.tags = ['wiki']

export default handler
