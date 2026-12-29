// DAFZZ BOT — IQC Dark (local template, no VXAPI / no image hosting)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["iqcdark"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat iOS Quote Chat tema gelap menggunakan template lokal.",
  "usage": ".iqcdark <teks> atau reply pesan"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/maker/iqcdark", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/iqcdark.js"
  const __vxExports = {}
  const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas")
  const fs = require("node:fs")
  const fsp = require("node:fs/promises")
  const path = require("node:path")

  const TEMPLATE_PATH = path.join(__dirname, "../../assets/iqcv2/black.jpg")
  const TEMP_DIR = path.join(process.cwd(), "temp")
  let templateCache = null
  let fontReady = false

  function registerFont() {
    if (fontReady) return
    const candidates = [
      path.join(__dirname, "../../assets/fonts/kalender/Inter-Regular.woff2"),
      path.join(__dirname, "../../assets/fonts/kalender/Inter-Medium.woff2"),
      path.join(__dirname, "../../data/Roboto_Medium.ttf")
    ]
    for (const file of candidates) {
      if (fs.existsSync(file)) {
        try { GlobalFonts.registerFromPath(file, file.toLowerCase().includes("roboto") ? "Roboto" : "Inter") } catch {}
      }
    }
    fontReady = true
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

  async function renderDarkQuote(message, timeText) {
    registerFont()
    if (!templateCache) {
      if (!fs.existsSync(TEMPLATE_PATH)) throw new Error("Template IQC Dark tidak ditemukan: " + TEMPLATE_PATH)
      templateCache = await loadImage(await fsp.readFile(TEMPLATE_PATH))
    }

    const base = templateCache
    const width = base.width
    const fontSize = Math.max(24, Math.round(width * 0.025))
    const lineHeight = Math.round(fontSize * 1.28)
    const fontFamily = fontReady ? "Inter" : "Arial"
    const padX = Math.round(width * 0.025)
    const padY = Math.round(fontSize * 0.42)
    const maxBubbleWidth = Math.min(Math.round(width * 0.78), width - 84)
    const x = Math.round(width * 0.036)
    const y = Math.round(base.height * 0.317)

    const probeCanvas = createCanvas(2, 2)
    const probe = probeCanvas.getContext("2d")
    probe.font = "500 " + fontSize + "px " + fontFamily
    const lines = wrapText(probe, message, maxBubbleWidth - padX * 2)
    const widest = Math.max(...lines.map(line => probe.measureText(line).width))
    const bubbleWidth = Math.min(maxBubbleWidth, Math.max(Math.round(width * 0.32), Math.ceil(widest + padX * 2)))
    const bubbleHeight = padY * 2 + lines.length * lineHeight + Math.round(fontSize * 0.72)
    const extra = Math.max(0, bubbleHeight - Math.round(base.height * 0.029))
    const canvas = createCanvas(width, base.height + extra)
    const ctx = canvas.getContext("2d")
    ctx.drawImage(base, 0, 0)

    // Tutup area bubble bawaan lalu gambar ulang sesuai panjang teks.
    ctx.fillStyle = "#050505"
    ctx.fillRect(0, y - 5, width, Math.max(bubbleHeight + 35, Math.round(base.height * 0.08)))
    if (extra > 0) {
      ctx.drawImage(base, 0, y + Math.round(base.height * 0.029), width,
        base.height - (y + Math.round(base.height * 0.029)),
        0, y + bubbleHeight, width, base.height - (y + Math.round(base.height * 0.029)))
    }

    const bubbleY = y
    roundedRect(ctx, x, bubbleY, bubbleWidth, bubbleHeight, Math.round(fontSize * 0.62))
    ctx.fillStyle = "#252525"
    ctx.fill()

    ctx.font = "500 " + fontSize + "px " + fontFamily
    ctx.fillStyle = "#F5F5F7"
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    let textY = bubbleY + padY + fontSize
    for (const line of lines) {
      ctx.fillText(line, x + padX, textY)
      textY += lineHeight
    }

    ctx.font = "500 " + Math.round(fontSize * 0.48) + "px " + fontFamily
    ctx.fillStyle = "#A8A8AD"
    ctx.textAlign = "right"
    ctx.fillText(timeText, x + bubbleWidth - padX, bubbleY + bubbleHeight - Math.round(padY * 0.55))
    return await canvas.encode("png")
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const message = String(text || (m.quoted && (m.quoted.text || m.quoted.caption)) || "").trim()
    if (!message) {
      return m.reply(
        "*IQC DARK — iOS QUOTE CHAT*\\n\\n" +
        "Gunakan: " + (usedPrefix || ".") + command + " <teks>\\n" +
        "Atau reply pesan teks lalu ketik " + (usedPrefix || ".") + command
      )
    }
    if (message.length > 1200) return m.reply("Teks terlalu panjang. Maksimal 1200 karakter.")
    try {
      await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
      const timeText = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false
      }).format(new Date()).replace(":", ".")
      const image = await renderDarkQuote(message, timeText)
      await conn.sendMessage(m.chat, { image, mimetype: "image/png", caption: "*DAFZZ BOT - IQC DARK*" }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[IQCDARK ERROR]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => null)
      return m.reply("Gagal membuat IQC Dark: " + (error.message || "Terjadi kesalahan."))
    }
  }

  handler.help = ["iqcdark <teks>"]
  handler.tags = ["maker"]
  handler.command = /^iqcdark$/i
  handler.limit = true
  handler.limit = 1
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
