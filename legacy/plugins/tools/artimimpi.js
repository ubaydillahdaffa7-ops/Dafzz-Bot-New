// DAFZZ BOT — Tafsir mimpi offline (database lokal)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["artimimpitool"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Cari tafsir mimpi dari database offline.",
  usage: ".artimimpitool <cerita mimpi>"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/artimimpi", __meta, async function () {
  const fs = require("fs")
  const path = require("path")
  const databasePath = path.join(__dirname, "../../data/arti-mimpi.json")
  let databaseCache

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  }

  function loadDatabase() {
    if (databaseCache) return databaseCache
    const raw = fs.readFileSync(databasePath, "utf8")
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.length) throw new Error("Database arti mimpi kosong atau formatnya tidak valid.")
    databaseCache = parsed
    return databaseCache
  }

  function findMatches(query) {
    const normalized = normalize(query)
    const words = new Set(normalized.split(" ").filter((word) => word.length > 2))
    return loadDatabase().map((entry) => {
      let score = 0
      for (const keyword of entry.keywords || []) {
        const key = normalize(keyword)
        if (!key) continue
        if (normalized.includes(key)) score = Math.max(score, key.length + 20)
        else {
          const overlap = key.split(" ").filter((word) => words.has(word)).length
          score = Math.max(score, overlap * 4)
        }
      }
      return { entry, score }
    }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 3)
  }

  const handler = async (m, { text, usedPrefix, command }) => {
    if (!text || !text.trim()) {
      return m.reply(
        "⌜ TAFSIR ARTI MIMPI OFFLINE ⌟\n\n" +
        "Ceritakan bagian utama mimpimu.\n" +
        "Contoh: " + usedPrefix + command + " melihat ular di rumah\n\n" +
        "Database tersimpan di perangkat bot dan tidak membutuhkan API key."
      )
    }

    try {
      const matches = findMatches(text)
      if (!matches.length) {
        const suggestions = loadDatabase().slice(0, 8).map((entry) => entry.title).join(", ")
        return m.reply(
          "⌜ TAFSIR MIMPI ⌟\n\n" +
          "Belum ada kata kunci yang cocok dengan cerita itu.\n" +
          "Coba sebutkan objek yang paling jelas, misalnya: " + suggestions
        )
      }

      const lines = [
        "⌜ TAFSIR ARTI MIMPI OFFLINE ⌟",
        "",
        "Mimpi: " + text.trim(),
        ""
      ]
      for (const item of matches) {
        lines.push("◈ *" + item.entry.title + "*")
        lines.push(item.entry.meaning)
        lines.push("")
      }
      lines.push("_Catatan: tafsir ini merupakan interpretasi budaya untuk hiburan, bukan ramalan, fakta ilmiah, atau kepastian tentang masa depan._")
      lines.push("")
      lines.push("Database lokal • tanpa VXAPI")
      await m.reply(lines.join("\n"))
    } catch (error) {
      console.error("[ARTIMIMPI OFFLINE]", error)
      await m.reply("✕ Database arti mimpi gagal dibaca: " + (error?.message || error))
    }
  }

  handler.help = ["artimimpitool <cerita mimpi>"]
  handler.tags = ["tools"]
  handler.command = /^(artimimpitool)$/i
  handler.limit = 1
  return handler
})
