// Informasi kota berbasis Wikipedia Indonesia REST API, tanpa VXAPI/API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["infokota", "daerah", "infodaerah"],
  category: "search",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Cari ringkasan informasi wilayah dari Wikipedia.",
  usage: ".infokota <nama kota/daerah>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/search/infokota", __meta, async function () {
  const fetch = require("../../lib/newlib/fetch.js")

  const handler = async (m, { text, usedPrefix, command, conn }) => {
    const query = String(text || "").trim()
    if (!query) return m.reply("Masukkan nama kota/daerah.\\nContoh: " + usedPrefix + command + " Bondowoso")
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const searchUrl = "https://id.wikipedia.org/w/api.php?action=query&list=search&srnamespace=0&srlimit=1&format=json&srsearch=" + encodeURIComponent(query)
      const searchRes = await fetch(searchUrl, { headers: { "User-Agent": "DAFZZBot/1.0 (public city info)" }, timeout: 15000 })
      if (!searchRes.ok) throw new Error("Wikipedia search HTTP " + searchRes.status)
      const search = await searchRes.json()
      const title = search?.query?.search?.[0]?.title
      if (!title) throw new Error("Informasi wilayah tidak ditemukan.")
      const summaryUrl = "https://id.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_"))
      const summaryRes = await fetch(summaryUrl, { headers: { "User-Agent": "DAFZZBot/1.0 (public city info)" }, timeout: 15000 })
      if (!summaryRes.ok) throw new Error("Ringkasan Wikipedia HTTP " + summaryRes.status)
      const data = await summaryRes.json()
      if (!data.extract) throw new Error("Ringkasan wilayah tidak tersedia.")
      let output = "⌜ INFORMASI WILAYAH ⌟\\n\\n"
      output += "Nama: " + (data.title || title) + "\\n"
      if (data.description) output += "Kategori: " + data.description + "\\n"
      output += "\\n" + data.extract.slice(0, 3000)
      output += "\\n\\nSumber: " + (data.content_urls?.desktop?.page || "Wikipedia Indonesia")
      output += "\\n\\nCatatan: ringkasan ensiklopedia; data administratif dapat berubah."
      await m.reply(output)
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[INFOKOTA]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Gagal memuat info wilayah: " + (error?.message || error))
    }
  }

  handler.help = ["infokota <nama kota>", "daerah <nama kota>"]
  handler.tags = ["search"]
  handler.command = /^(infokota|daerah|infodaerah)$/i
  handler.limit = 1
  return handler
})
