// Data gempa BMKG + prakiraan cuaca Open-Meteo. Keduanya tanpa API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["bmkg", "cuacabmkg"],
  category: "search",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Info gempa BMKG dan prakiraan cuaca tanpa API key.",
  usage: ".bmkg atau .cuacabmkg <nama kota>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/search/bmkg", __meta, async function () {
  const fetch = require("../../lib/newlib/fetch.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const isWeather = /^(cuacabmkg)$/i.test(command)
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      let output = ""

      if (!isWeather) {
        const response = await fetch("https://www.bmkg.go.id/publik/gempa", { timeout: 15000 })
        if (!response.ok) throw new Error("BMKG merespons HTTP " + response.status)
        const json = await response.json()
        const quake = json?.Infogempa?.gempa || json?.gempa || json?.data?.gempa
        if (!quake) throw new Error("Struktur data gempa BMKG tidak dikenali.")
        output = "⌜ INFO GEMPA TERBARU — BMKG ⌟\\n\\n"
        output += "Tanggal: " + (quake.Tanggal || quake.tanggal || "-") + "\\n"
        output += "Waktu: " + (quake.Jam || quake.jam || "-") + "\\n"
        output += "Magnitudo: " + (quake.Magnitude || quake.magnitude || "-") + "\\n"
        output += "Kedalaman: " + (quake.Kedalaman || quake.kedalaman || "-") + "\\n"
        output += "Wilayah: " + (quake.Wilayah || quake.wilayah || "-") + "\\n"
        output += "Potensi: " + (quake.Potensi || quake.potensi || "Tidak tersedia") + "\\n"
        output += "\\nSumber: BMKG — data terbuka."
      } else {
        const city = String(text || "").trim()
        if (!city) return m.reply("Masukkan nama kota.\\nContoh: " + usedPrefix + command + " Bondowoso")
        const geoUrl = "https://geocoding-api.open-meteo.com/v1/search?count=1&language=id&format=json&name=" + encodeURIComponent(city)
        const geoRes = await fetch(geoUrl, { timeout: 15000 })
        if (!geoRes.ok) throw new Error("Geocoding HTTP " + geoRes.status)
        const geo = await geoRes.json()
        const place = geo?.results?.[0]
        if (!place) throw new Error("Lokasi tidak ditemukan: " + city)
        const weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude + "&longitude=" + place.longitude + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto"
        const weatherRes = await fetch(weatherUrl, { timeout: 15000 })
        if (!weatherRes.ok) throw new Error("Prakiraan cuaca HTTP " + weatherRes.status)
        const weather = await weatherRes.json()
        const current = weather?.current
        if (!current) throw new Error("Data cuaca saat ini tidak tersedia.")
        const codes = {0:"Cerah",1:"Cerah",2:"Cerah berawan",3:"Berawan",45:"Berkabut",48:"Kabut tebal",51:"Gerimis",53:"Gerimis",55:"Gerimis lebat",61:"Hujan ringan",63:"Hujan sedang",65:"Hujan lebat",71:"Salju ringan",80:"Hujan lokal",81:"Hujan lokal sedang",82:"Hujan lokal lebat",95:"Hujan petir",96:"Hujan petir",99:"Hujan petir lebat"}
        output = "⌜ PRAKIRAAN CUACA ⌟\\n\\n"
        output += "Lokasi: " + [place.name, place.admin1, place.country].filter(Boolean).join(", ") + "\\n"
        output += "Kondisi: " + (codes[current.weather_code] || "Kode " + current.weather_code) + "\\n"
        output += "Suhu: " + current.temperature_2m + " °C\\n"
        output += "Terasa: " + current.apparent_temperature + " °C\\n"
        output += "Kelembapan: " + current.relative_humidity_2m + " %\\n"
        output += "Curah hujan: " + current.precipitation + " mm\\n"
        output += "Kecepatan angin: " + current.wind_speed_10m + " km/jam\\n"
        output += "Waktu lokal: " + current.time + "\\n\\nSumber: Open-Meteo (prakiraan, bukan data observasi BMKG)."
      }

      await m.reply(output)
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[BMKG]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal mengambil data: " + (error?.message || error))
    }
  }

  handler.help = ["bmkg (gempa terbaru)", "cuacabmkg <nama kota>"]
  handler.tags = ["search"]
  handler.command = /^(bmkg|cuacabmkg)$/i
  handler.limit = 1
  return handler
})
