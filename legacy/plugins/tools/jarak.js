// DAFZZ BOT
'use strict'
// .jarak Jakarta | Bandung — estimasi jarak garis lurus + waktu darat (data OpenStreetMap Nominatim).
const UA = 'DAFZZ BOT-Bot/1.0 (jarak)'

async function geocode(q) {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, {
    headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000)
  })
  if (!res.ok) throw new Error(`Nominatim ${res.status}`)
  const j = await res.json()
  return j?.[0] ? { lat: +j[0].lat, lon: +j[0].lon, name: String(j[0].display_name).split(',')[0] } : null
}

const haversine = (a, b) => {
  const r = Math.PI / 180, R = 6371
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

module.exports = {
  name: 'jarak',
  category: 'tools',
  desc: 'Estimasi jarak dua kota (.jarak asal | tujuan)',

  async run({ text, prefix, reply }) {
    const [from, to] = String(text || '').split('|').map((s) => s.trim())
    if (!from || !to) return reply(`📍 *ESTIMASI JARAK KOTA*\n\nFormat: ${prefix}jarak asal | tujuan\nContoh: ${prefix}jarak Jakarta | Bandung`)
    try {
      const a = await geocode(from)
      await new Promise((r) => setTimeout(r, 1100)) // Nominatim: maks 1 request/detik
      const b = await geocode(to)
      if (!a || !b) return reply('❌ Salah satu atau kedua kota tidak ditemukan di peta!')
      const km = Math.round(haversine(a, b))
      return reply(`📍 *ESTIMASI JARAK*\n\n🚩 Asal   : *${a.name}*\n🏁 Tujuan : *${b.name}*\n📏 Jarak  : *± ${km.toLocaleString('id-ID')} km* (garis lurus)\n🚗 Estimasi: *± ${(km / 60).toFixed(1)} jam* perjalanan darat (rata-rata 60 km/jam)`)
    } catch (e) {
      return reply(`❌ Terjadi kendala saat mengambil data jarak: ${e.message}`)
    }
  }
}
