// ai/sora2-video — Wan 2.2 text-to-video, memakai backend bersama soravideo
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["sora2-video", "sora2video"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Text-to-video menggunakan Wan 2.2",
  "usage": ".sora2-video <prompt>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/sora2-video", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/sora2-video.js"
  const { generateWan22TextVideo } = require("../../lib/public-ai-media.js")

  const handler = async (m, { conn, usedPrefix, command, text }) => {
    if (!text?.trim()) return m.reply("Masukkan prompt video.\\nContoh: " + usedPrefix + command + " cinematic shot of a futuristic city in the rain")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {})
      await m.reply("🎬 *Wan 2.2 sedang membuat video dari teks...*\\nGPU publik memakai antrean; proses dapat memerlukan beberapa menit.")
      const videoUrl = await generateWan22TextVideo(text.trim())
      await conn.sendMessage(m.chat, {
        video: { url: videoUrl },
        mimetype: "video/mp4",
        caption: "✓ *WAN 2.2 — AI GENERATED VIDEO*\\n\\n*Prompt:* " + text.trim() + "\\n\\n_Label: video dibuat dengan AI._"
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {})
    } catch (e) {
      console.error("[Wan2.2 Sora2Video]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ *Wan 2.2:* " + (e.message || "Gagal membuat video."))
    }
  }

  handler.help = ["sora2-video <prompt>", "sora2video <prompt>"]
  handler.tags = ["ai"]
  handler.premium = true
  handler.command = /^(sora2-video|sora2video|sora2)$/i
  handler.limit = 3
  return handler
})
