// Wallpaper search via Wikimedia Commons public API — no VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["wallpaper", "wallpapers"],
  category: "search",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Cari wallpaper dari Wikimedia Commons.",
  usage: ".wallpaper <kata kunci>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/search/wallpaper", __meta, async function () {
  const fetch = require("../../lib/newlib/fetch.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const query = String(text || "wallpaper nature").trim()
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const endpoint = "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=" + encodeURIComponent(query) + "&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=1600"
      const response = await fetch(endpoint, { headers: { "User-Agent": "DAFZZBot/1.0 (Wikimedia Commons wallpaper search)" }, timeout: 20000 })
      if (!response.ok) throw new Error("Wikimedia HTTP " + response.status)
      const data = await response.json()
      const pages = (data?.query?.pages || []).filter(page => page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url)
      if (!pages.length) throw new Error("Wallpaper tidak ditemukan untuk: " + query)
      const page = pages[Math.floor(Math.random() * pages.length)]
      const info = page.imageinfo[0]
      const meta = info.extmetadata || {}
      const clean = value => String(value?.value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim()
      const artist = clean(meta.Artist)
      const license = clean(meta.LicenseShortName)
      const source = "https://commons.wikimedia.org/wiki/" + encodeURIComponent(page.title.replace(/ /g, "_"))
      let caption = "⌜ WALLPAPER SEARCH ⌟\n\n"
      caption += "Judul: " + page.title.replace(/^File:/, "") + "\n"
      if (artist) caption += "Kreator: " + artist.slice(0, 220) + "\n"
      if (license) caption += "Lisensi: " + license + "\n"
      caption += "Sumber: " + source + "\n\nWikimedia Commons • kata kunci: " + query
      await conn.sendMessage(m.chat, { image: { url: info.thumburl || info.url }, caption }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[WALLPAPER]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal mencari wallpaper: " + (error?.message || error))
    }
  }

  handler.help = ["wallpaper [query]"]
  handler.tags = ["search"]
  handler.command = /^(wallpaper|wallpapers)$/i
  handler.limit = 1
  return handler
})
