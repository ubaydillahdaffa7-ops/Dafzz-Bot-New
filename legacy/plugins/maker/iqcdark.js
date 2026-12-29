// DAFZZ BOT — IQWA DARK
// Render menggunakan sharp agar tidak bergantung pada native binding @napi-rs/canvas.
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
  const __dirname = __vdir
  const fs = require("node:fs")
  const path = require("node:path")
  const sharp = require("sharp")

  const TEMPLATE_PATH = path.join(__dirname, "../../assets/iqcv2/black.jpg")
  const escapeXml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char])

  function wrapText(value, maxChars = 42) {
    const lines = []
    for (const paragraph of String(value).replace(/\r/g, "").split("\n")) {
      const words = paragraph.split(/\s+/).filter(Boolean)
      if (!words.length) {
        lines.push("")
        continue
      }
      let line = ""
      for (const word of words) {
        const candidate = line ? line + " " + word : word
        if ([...candidate].length <= maxChars) {
          line = candidate
          continue
        }
        if (line) lines.push(line)
        if ([...word].length <= maxChars) {
          line = word
          continue
        }
        line = ""
        for (const char of [...word]) {
          if (line && [...line].length >= maxChars) {
            lines.push(line)
            line = char
          } else line += char
        }
      }
      if (line) lines.push(line)
    }
    return lines.length ? lines : [""]
  }

  async function renderQuote(message, timeText) {
    if (!fs.existsSync(TEMPLATE_PATH)) throw new Error("Template black.jpg tidak ditemukan")

    const meta = await sharp(TEMPLATE_PATH).metadata()
    const scale = meta.width / 736
    const cropX = Math.round(40 * scale)
    const cropY = Math.round(330 * scale)
    const outputWidth = Math.round(560 * scale)
    const bubbleX = Math.round(35 * scale)
    const bubbleY = Math.round(32 * scale)
    const bubbleWidth = Math.round(500 * scale)
    const padX = Math.round(20 * scale)
    const fontSize = Math.round(25 * scale)
    const lineHeight = Math.round(34 * scale)
    const lines = wrapText(message, Math.max(16, Math.floor(42 / scale)))
    const bubbleHeight = Math.round(18 * scale) + lines.length * lineHeight + Math.round(30 * scale)
    const outputHeight = bubbleY + bubbleHeight + Math.round(28 * scale)
    const cropHeight = Math.min(outputHeight, meta.height - cropY)

    if (cropHeight <= 0 || cropX + outputWidth > meta.width) {
      throw new Error("Ukuran template black.jpg tidak sesuai")
    }

    const textNodes = lines.map((line, index) =>
      '<text x="' + (bubbleX + padX) + '" y="' + (bubbleY + Math.round(22 * scale) + fontSize + index * lineHeight) +
      '" font-family="Arial,sans-serif" font-size="' + fontSize +
      '" font-weight="500" fill="#F4F4F5">' + escapeXml(line) + '</text>'
    ).join("")

    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + outputWidth + '" height="' + outputHeight + '">' +
      '<rect x="' + bubbleX + '" y="' + bubbleY + '" width="' + bubbleWidth + '" height="' + bubbleHeight +
      '" rx="' + Math.round(32 * scale) + '" fill="#242525"/>' +
      textNodes +
      '<text x="' + (bubbleX + bubbleWidth - padX) + '" y="' + (bubbleY + bubbleHeight - Math.round(10 * scale)) +
      '" text-anchor="end" font-family="Arial,sans-serif" font-size="' + Math.round(14 * scale) +
      '" fill="#A8A8AD">' + escapeXml(timeText) + '</text></svg>'
    )

    let background = sharp(TEMPLATE_PATH).extract({
      left: cropX, top: cropY, width: outputWidth, height: cropHeight
    })
    if (outputHeight > cropHeight) {
      background = background.extend({
        bottom: outputHeight - cropHeight,
        background: { r: 25, g: 25, b: 25, alpha: 1 }
      })
    }

    return await background
      .composite([{ input: svg, left: 0, top: 0 }])
      .png()
      .toBuffer()
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const targetText = String(text || (m.quoted && (m.quoted.text || m.quoted.caption)) || "").trim()
    if (!targetText) {
      return m.reply(
        "*IQWA DARK*\n\n" +
        "Ketik: " + (usedPrefix || ".") + command + " <teks>\n" +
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
      await conn.sendMessage(m.chat, { image, mimetype: "image/png" }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[IQWADARK ERROR]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => null)
      return m.reply("Gagal membuat IQWA Dark: " + (error.message || "Terjadi kesalahan."))
    }
  }

  handler.help = ["iqwadark <teks>"]
  handler.tags = ["maker"]
  handler.command = /^iqwadark$/i
  handler.limit = true
  Object.defineProperty({}, "unused", { value: true })
  return { default: handler }
})
