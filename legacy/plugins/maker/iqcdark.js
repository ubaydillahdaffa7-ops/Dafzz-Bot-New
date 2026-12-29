// DAFZZ BOT — IQC Dark
// Menggunakan black.jpg sebagai wallpaper/template, hanya area bubble chat yang dirender.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["iqwadark"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat iOS Quote Chat tema gelap.",
  "usage": ".iqwadark <teks> atau reply pesan"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/iqcdark", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/iqcdark.js"
  const __vxExports = {}
  const fs = require("node:fs")
  const path = require("node:path")
  const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas")

  const TEMPLATE_PATH = path.join(__dirname, "../../assets/iqcv2/black.jpg")
  let templateCache = null
  let fontsLoaded = false

  function loadFonts() {
    if (fontsLoaded) return
    const candidates = [
      [path.join(__dirname, "../../assets/fonts/kalender/Inter-Regular.woff2"), "Inter"],
      [path.join(__dirname, "../../assets/fonts/kalender/Inter-Medium.woff2"), "Inter"],
      [path.join(__dirname, "../../data/Roboto_Medium.ttf"), "Roboto"]
    ]
    for (const [file, family] of candidates) {
      if (fs.existsSync(file)) {
        try { GlobalFonts.registerFromPath(file, family) } catch {}
      }
    }
    fontsLoaded = true
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + w, y, x + w, y + h, radius)
    ctx.arcTo(x + w, y + h, x, y + h, radius)
    ctx.arcTo(x, y + h, x, y, radius)
    ctx.arcTo(x, y, x + w, y, radius)
    ctx.closePath()
  }

  function wrapText(ctx, value, maxWidth) {
    const lines = []
    for (const paragraph of String(value).replace(/\\r/g, "").split("\\n")) {
      const words = paragraph.split(/\\s+/).filter(Boolean)
      if (!words.length) { lines.push(""); continue }
      let line = ""
      for (const word of words) {
        const candidate = line ? line + " " + word : word
        if (ctx.measureText(candidate).width <= maxWidth) line = candidate
        else {
          if (line) lines.push(line)
          if (ctx.measureText(word).width <= maxWidth) line = word
          else {
            line = ""
            for (const char of [...word]) {
              if (line && ctx.measureText(line + char).width > maxWidth) {
                lines.push(line)
                line = char
              } else line += char
            }
          }
        }
      }
      if (line) lines.push(line)
    }
    return lines.length ? lines : [""]
  }

  async function renderQuote(message, timeText) {
    loadFonts()
    if (!templateCache) {
      if (!fs.existsSync(TEMPLATE_PATH)) throw new Error("Template black.jpg tidak ditemukan")
      templateCache = await loadImage(TEMPLATE_PATH)
    }

    const base = templateCache
    // Koordinat crop mengikuti area bubble pada black.jpg (736 × 1600).
    const scale = base.width / 736
    const cropX = Math.round(40 * scale)
    const cropY = Math.round(330 * scale)
    const outputWidth = Math.round(560 * scale)
    const bubbleX = Math.round(35 * scale)
    const bubbleY = Math.round(32 * scale)
    const bubbleWidth = Math.round(500 * scale)
    const padX = Math.round(20 * scale)
    const fontSize = Math.round(25 * scale)
    const lineHeight = Math.round(34 * scale)
    const timeSize = Math.round(14 * scale)
    const family = fontsLoaded ? "Inter" : "Arial"

    const measureCanvas = createCanvas(2, 2)
    const measure = measureCanvas.getContext("2d")
    measure.font = "500 " + fontSize + "px " + family
    const lines = wrapText(measure, message, bubbleWidth - padX * 2 - Math.round(12 * scale))
    const bubbleHeight = Math.round(18 * scale) + lines.length * lineHeight + Math.round(30 * scale)
    const topPad = Math.round(22 * scale)
    const bottomPad = Math.round(28 * scale)
    const outputHeight = bubbleY + bubbleHeight + bottomPad

    const canvas = createCanvas(outputWidth, outputHeight)
    const ctx = canvas.getContext("2d")

    // Ambil wallpaper gelap dari black.jpg, tetapi jangan ikutkan reaction bar/menu.
    ctx.drawImage(
      base,
      cropX, cropY, outputWidth, outputHeight,
      0, 0, outputWidth, outputHeight
    )

    roundedRect(ctx, bubbleX, bubbleY, bubbleWidth, bubbleHeight, Math.round(32 * scale))
    ctx.fillStyle = "#242525"
    ctx.fill()

    ctx.font = "500 " + fontSize + "px " + family
    ctx.fillStyle = "#F4F4F5"
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    let textY = bubbleY + topPad + fontSize
    for (const line of lines) {
      ctx.fillText(line, bubbleX + padX, textY)
      textY += lineHeight
    }

    ctx.font = "500 " + timeSize + "px " + family
    ctx.fillStyle = "#A8A8AD"
    ctx.textAlign = "right"
    ctx.fillText(timeText, bubbleX + bubbleWidth - padX, bubbleY + bubbleHeight - Math.round(10 * scale))

    return await canvas.encode("png")
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const targetText = String(text || (m.quoted && (m.quoted.text || m.quoted.caption)) || "").trim()
    if (!targetText) {
      return m.reply(
        "*IQC DARK*\\n\\n" +
        "Ketik: " + (usedPrefix || ".") + command + " <teks>\\n" +
        "Atau reply pesan teks lalu ketik " + (usedPrefix || ".") + command
      )
    }
    if (targetText.length > 1200) return m.reply("Teks terlalu panjang. Maksimal 1200 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const timeText = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false
      }).format(new Date()).replace(":", ".")
      const image = await renderQuote(targetText, timeText)
      // Kirim sebagai gambar langsung, tanpa caption tambahan.
      await conn.sendMessage(m.chat, { image, mimetype: "image/png" }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[IQCDARK ERROR]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => null)
      return m.reply("Gagal membuat IQC Dark: " + (error.message || "Terjadi kesalahan."))
    }
  }

  handler.help = ["iqwadark <teks>"]
  handler.tags = ["maker"]
  handler.command = /^iqwadark$/i
  handler.limit = true
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
