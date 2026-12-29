// ai/notrack — pemisahan vokal dan instrumental menggunakan Demucs ONNX
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["notrack"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Pisahkan vokal dan instrumental dari audio",
  "usage": ".notrack (reply audio)"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/notrack", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/notrack.js"
  const { separateDemucs } = require("../../lib/public-ai-media.js")

  const handler = async (m, { conn, usedPrefix, command }) => {
    const q = m.quoted || m
    const mime = q?.msg?.mimetype || q?.mimetype || m?.msg?.mimetype || ""
    const isAudio = /^audio\\//i.test(mime) || /audioMessage/i.test(q?.mtype || m?.mtype || "")
    if (!isAudio || typeof q.download !== "function") {
      return m.reply("Reply/kirim file audio dengan caption command ini.\\nContoh: reply audio lalu ketik *" + usedPrefix + command + "*\\n\\nBatas Space publik: maksimal 20 MB dan pemrosesan hanya 30 detik pertama.")
    }

    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } }).catch(() => {})
      await m.reply("🎧 *Demucs sedang memisahkan audio...*\\nGPU publik memakai antrean. Untuk Space gratis ini, hasil dibatasi 30 detik pertama.")
      const buffer = await q.download()
      if (!buffer?.length) throw new Error("Gagal mengunduh audio.")
      const result = await separateDemucs(buffer, "dafzz-audio", mime || "audio/mpeg")
      await conn.sendMessage(m.chat, {
        audio: result.vocals,
        mimetype: "audio/wav",
        fileName: "dafzz-vocals.wav",
        ptt: false
      }, { quoted: m })
      await conn.sendMessage(m.chat, {
        audio: result.instrumental,
        mimetype: "audio/wav",
        fileName: "dafzz-instrumental.wav",
        ptt: false
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => {})
    } catch (e) {
      console.error("[NoTrack Demucs]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ *Demucs:* " + (e.message || "Gagal memisahkan audio."))
    }
  }

  handler.help = ["notrack (reply audio)"]
  handler.tags = ["ai"]
  handler.command = ["notrack"]
  handler.limit = true
  handler.premium = false
  return handler
})
