// Wikimedia Commons search — public API langsung, tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["wikimedia"],
  category: "search",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Cari gambar Wikimedia Commons tanpa VXAPI.",
  usage: ".wikimedia <query>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/search/wikimedia", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/wikimedia.js"
  const fetch = require("../../lib/newlib/fetch.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const query = String(text || "").trim()
    if (!query) return m.reply("Masukkan kata kunci gambar.\nContoh: " + usedPrefix + command + " Monas Jakarta")

    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const endpoint = "https://commons.wikimedia.org/w/api.php" +
        "?action=query&format=json&formatversion=2&generator=search" +
        "&gsrsearch=" + encodeURIComponent(query) +
        "&gsrnamespace=6&gsrlimit=12&prop=imageinfo" +
        "&iiprop=url|extmetadata&iiurlwidth=1200"
      const response = await fetch(endpoint, {
        headers: { "User-Agent": "DAFZZBot/1.0 (Wikimedia Commons search)" }
      })
      const data = await response.json()
      const pages = data?.query?.pages || []
      const candidates = pages.filter(page => {
        const info = page.imageinfo?.[0]
        return info && (info.thumburl || info.url)
      })
      if (!candidates.length) throw new Error("Gambar tidak ditemukan di Wikimedia Commons.")

      const page = candidates[Math.floor(Math.random() * candidates.length)]
      const info = page.imageinfo[0]
      const imageUrl = info.thumburl || info.url
      const meta = info.extmetadata || {}
      const clean = value => String(value?.value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim()
      const artist = clean(meta.Artist)
      const license = clean(meta.LicenseShortName)
      const source = "https://commons.wikimedia.org/wiki/" + encodeURIComponent(page.title.replace(/ /g, "_"))
      let caption = "⌜ WIKIMEDIA COMMONS ⌟\n\n"
      caption += "Judul: " + page.title.replace(/^File:/, "") + "\n"
      if (artist) caption += "Kreator: " + artist.slice(0, 250) + "\n"
      if (license) caption += "Lisensi: " + license + "\n"
      caption += "Sumber: " + source + "\n\n"
      caption += "Pencarian langsung Wikimedia Commons • tanpa VXAPI/API key."
      await conn.sendMessage(m.chat, { image: { url: imageUrl }, caption }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[WIKIMEDIA]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal mencari Wikimedia: " + (error?.message || error))
    }
  }

  handler.help = ["wikimedia <query>"]
  handler.tags = ["search"]
  handler.command = /^wikimedia$/i
  handler.limit = 1
  return handler
})
