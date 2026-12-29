// ai/soravideo — Wan 2.2 text-to-video melalui public Hugging Face Space
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["soravideo", "aisora", "text2video2"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Text-to-video menggunakan Wan 2.2",
  "usage": ".soravideo <prompt>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/soravideo", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/soravideo.js"
  const { generateWan22TextVideo } = require("../../lib/public-ai-media.js")

  const handler = async (m, { conn, usedPrefix, command, text }) => {
    if (!text?.trim()) return m.reply("Masukkan prompt video.\\nContoh: " + usedPrefix + command + " cinematic aerial view of a quiet tropical island at sunrise")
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
      console.error("[Wan2.2 SoraVideo]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ *Wan 2.2:* " + (e.message || "Gagal membuat video."))
    }
  }

  handler.help = ["soravideo <prompt>"]
  handler.tags = ["ai"]
  handler.premium = true
  handler.command = /^(soravideo|aisora|text2video2)$/i
  handler.limit = 3
  return handler
})
