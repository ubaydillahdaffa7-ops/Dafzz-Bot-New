// DAFZZ BOT — conservative Lua minifier/obfuscation-lite, fully local (no API key).
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["obflua", "encodelua", "obfuscatelua", "obfuscate"],
  category: "tools",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Minify kode Lua secara lokal dengan mempertahankan literal dan token.",
  usage: ".obflua (reply file .lua / ketik kode)"
}
module.exports = __vx.plugin("vxnew/tools/obflua", __meta, async function () {
  function longBracketEnd(source, start) {
    if (source[start] !== "[") return -1
    let i = start + 1
    while (source[i] === "=") i++
    if (source[i] !== "[") return -1
    const close = "]" + "=".repeat(i - start - 1) + "]"
    const end = source.indexOf(close, i + 1)
    return end < 0 ? source.length : end + close.length
  }
  function minifyLua(source) {
    let out = "", i = 0
    const pushSpace = () => { if (out && !out.endsWith(" ")) out += " " }
    while (i < source.length) {
      const ch = source[i]
      if (/\s/.test(ch)) { pushSpace(); i++; continue }
      if (ch === "-" && source[i + 1] === "-") {
        const longEnd = longBracketEnd(source, i + 2)
        if (longEnd >= 0) { pushSpace(); i = longEnd; continue }
        pushSpace()
        i += 2
        while (i < source.length && source[i] !== "\n" && source[i] !== "\r") i++
        continue
      }
      if (ch === "'" || ch === '"') {
        const quote = ch, start = i++
        while (i < source.length) {
          if (source[i] === "\\") { i += 2; continue }
          if (source[i] === quote) { i++; break }
          i++
        }
        out += source.slice(start, Math.min(i, source.length))
        continue
      }
      if (ch === "[") {
        const end = longBracketEnd(source, i)
        if (end >= 0) { out += source.slice(i, end); i = end; continue }
      }
      // Keep all other source characters exactly; whitespace is only collapsed,
      // never removed between tokens, so identifiers/operators cannot merge.
      out += ch
      i++
    }
    return out.trim().replace(/[ \t]+\n/g, "\n")
  }
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    let source = String(text || "")
    let filename = "script.lua"
    try {
      if (mime && (mime.includes("text") || mime.includes("octet-stream") || mime.includes("document"))) {
        const buffer = await q.download()
        if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("File tidak dapat dibaca.")
        if (buffer.length > 1024 * 1024) throw new Error("Ukuran file maksimal 1 MB.")
        source = buffer.toString("utf8")
        filename = String(info.fileName || info.filename || "script.lua").replace(/[^a-zA-Z0-9._-]/g, "_")
      }
      if (!source.trim()) return m.reply("⌜ LUA MINIFIER • LOCAL ⌟\n\nReply file .lua atau ketik kode setelah command.\nContoh: " + usedPrefix + command + " print('Hello')")
      if (Buffer.byteLength(source, "utf8") > 1024 * 1024) throw new Error("Kode maksimal 1 MB.")
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const output = minifyLua(source)
      if (!output) throw new Error("Kode kosong setelah diproses.")
      const outName = filename.toLowerCase().endsWith(".lua") ? filename.replace(/\.lua$/i, "") + "_min.lua" : filename + "_min.lua"
      const before = Buffer.byteLength(source, "utf8")
      const after = Buffer.byteLength(output, "utf8")
      await conn.sendMessage(m.chat, {
        document: Buffer.from(output, "utf8"),
        fileName: outName,
        mimetype: "text/plain",
        caption: "⌜ LUA MINIFY BERHASIL ⌟\n\nFile: " + outName + "\nUkuran: " + before + " → " + after + " byte\nMode: whitespace/comment reduction • lokal\nCatatan: ini minifikasi konservatif, bukan enkripsi atau pengacak nama variabel."
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[OBFLUA LOCAL]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Obflua gagal: " + (e.message || e))
    }
  }
  handler.help = ["obflua (reply file .lua / kode)", "encodelua (reply file .lua)"]
  handler.tags = ["tools"]
  handler.command = /^(obflua|encodelua|obfuscatelua|obfuscate)$/i
  handler.limit = 1
  return handler
})
