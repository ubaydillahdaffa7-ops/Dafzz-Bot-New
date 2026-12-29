// ai/sunomusic — Meta MusicGen melalui public Hugging Face Space
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["sunomusic", "aimusic", "buatlagu"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Generasi musik dari prompt menggunakan MusicGen",
  "usage": ".sunomusic <deskripsi musik>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/sunomusic", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/sunomusic.js"
  const { generateMusicGen } = require("../../lib/public-ai-media.js")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text?.trim()) {
      return m.reply("Masukkan deskripsi musik yang ingin dibuat.\\nContoh: " + usedPrefix + command + " upbeat pop, bright synths, punchy drums, instrumental")
    }
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {})
      await m.reply("🎵 *MusicGen sedang membuat musik...*\\nSpace publik memakai GPU bersama; antrean dapat memerlukan beberapa menit.")
      const audio = await generateMusicGen(text.trim())
      await conn.sendMessage(m.chat, {
        audio,
        mimetype: "audio/wav",
        fileName: "dafzz-musicgen.wav",
        ptt: false,
        caption: "✓ *MUSICGEN — AI GENERATED MUSIC*\\n\\n*Prompt:* " + text.trim()
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {})
    } catch (e) {
      console.error("[MusicGen]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ *MusicGen:* " + (e.message || "Gagal membuat musik. Space mungkin sedang sibuk."))
    }
  }

  handler.help = ["sunomusic <deskripsi musik>"]
  handler.tags = ["ai"]
  handler.premium = true
  handler.command = /^(sunomusic|aimusic|buatlagu)$/i
  handler.limit = 5
  return handler
})
