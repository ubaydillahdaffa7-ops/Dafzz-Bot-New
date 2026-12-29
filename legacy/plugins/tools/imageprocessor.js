// DAFZZ BOT — local image + text toolkit (Sharp/SVG/JavaScript, no external API)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["resizeimg", "cropimg", "convertimg", "imginfo", "texttool", "textcard"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Resize, crop, konversi, metadata gambar, olah teks, dan kartu teks secara lokal.",
  usage: ".resizeimg 1280x720 | .cropimg 800x800 | .convertimg webp | .imginfo | .texttool upper <teks> | .textcard <teks>"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/imageprocessor", __meta, async function () {
  const sharp = require("sharp")
  const MAX_BYTES = 25 * 1024 * 1024
  const MAX_PIXELS = 40000000

  function xml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]))
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / 1024 / 1024).toFixed(2) + " MB"
  }

  async function getImage(m) {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || q.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) throw new Error("Reply atau kirim gambar terlebih dahulu.")
    const input = await q.download()
    if (!Buffer.isBuffer(input) || !input.length) throw new Error("Gambar gagal diunduh.")
    if (input.length > MAX_BYTES) throw new Error("Ukuran gambar maksimal 25 MB.")
    const image = sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" }).rotate()
    const rawMeta = await image.metadata()
    if (!rawMeta.width || !rawMeta.height) throw new Error("Dimensi gambar tidak valid.")
    if ((rawMeta.pages || 1) > 1) throw new Error("Gambar animasi tidak diproses agar frame/animasi tidak hilang.")
    const swap = [5, 6, 7, 8].includes(rawMeta.orientation)
    const meta = { ...rawMeta, width: swap ? rawMeta.height : rawMeta.width, height: swap ? rawMeta.width : rawMeta.height }
    return { q, input, image, meta }
  }

  function outputFormat(format, meta) {
    const source = String(meta.format || "").toLowerCase()
    const selected = String(format || (["jpeg", "png", "webp", "avif"].includes(source) ? source : "png")).toLowerCase()
    if (["jpg", "jpeg"].includes(selected)) return "jpeg"
    if (["png", "webp", "avif"].includes(selected)) return selected
    throw new Error("Format tidak didukung. Pilih jpg, png, webp, atau avif.")
  }

  function encode(pipeline, format) {
    if (format === "jpeg") return pipeline.flatten({ background: "#ffffff" }).jpeg({ quality: 100, mozjpeg: true, chromaSubsampling: "4:4:4" })
    if (format === "png") return pipeline.png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    if (format === "webp") return pipeline.webp({ lossless: true, effort: 6, nearLossless: false })
    if (format === "avif") return pipeline.avif({ quality: 100, effort: 6, chromaSubsampling: "4:4:4" })
    throw new Error("Format keluaran tidak didukung.")
  }

  function losslessFormat(meta) {
    // Resize/crop must not introduce a second lossy encode: PNG for JPEG/AVIF,
    // lossless WebP for WebP, and PNG for all other supported source formats.
    return meta.format === "webp" ? "webp" : "png"
  }

  function wrapText(value, maxChars = 30, maxLines = 12) {
    const words = String(value).replace(/\r/g, "").split(/\s+/).filter(Boolean)
    const lines = []
    let line = ""
    for (const word of words) {
      let part = word
      while ([...part].length > maxChars) {
        if (line) { lines.push(line); line = "" }
        lines.push([...part].slice(0, maxChars).join(""))
        part = [...part].slice(maxChars).join("")
      }
      const next = line ? line + " " + part : part
      if ([...next].length > maxChars && line) {
        lines.push(line)
        line = part
      } else line = next
      if (lines.length >= maxLines) break
    }
    if (line && lines.length < maxLines) lines.push(line)
    if (words.length && lines.length === maxLines) lines[maxLines - 1] = lines[maxLines - 1].replace(/[.…]*$/, "") + "…"
    return lines.length ? lines : [""]
  }

  async function sendImage(conn, m, buffer, mime, caption, filename) {
    if (mime === "image/avif") {
      await conn.sendMessage(m.chat, { document: buffer, mimetype: mime, fileName: filename || "dafzz-image.avif", caption }, { quoted: m })
      return
    }
    await conn.sendMessage(m.chat, { image: buffer, mimetype: mime, caption }, { quoted: m })
  }

  const handler = async (m, { conn, text, command, usedPrefix }) => {
    const cmd = String(command || "").toLowerCase()
    const args = String(text || "").trim()
    try {
      if (cmd === "texttool") {
        const split = args.match(/^(upper|lower|title|reverse|trim|length|words|lines)\s+([\s\S]*)$/i)
        if (!split || !split[2]) return m.reply(
          "⌜ TEXT TOOL • JAVASCRIPT LOCAL ⌟\n\n" +
          "Mode: upper, lower, title, reverse, trim, length, words, lines\n" +
          "Contoh: " + usedPrefix + command + " upper Halo DAFZZ"
        )
        const mode = split[1].toLowerCase()
        const value = split[2]
        let result
        if (mode === "upper") result = value.toLocaleUpperCase("id-ID")
        else if (mode === "lower") result = value.toLocaleLowerCase("id-ID")
        else if (mode === "title") result = value.toLocaleLowerCase("id-ID").replace(/(^|\s)\p{L}/gu, c => c.toLocaleUpperCase("id-ID"))
        else if (mode === "reverse") result = [...value].reverse().join("")
        else if (mode === "trim") result = value.split("\n").map(line => line.trim()).join("\n").trim()
        else if (mode === "length") result = "Karakter: " + [...value].length + "\nByte UTF-8: " + Buffer.byteLength(value, "utf8")
        else if (mode === "words") result = "Jumlah kata: " + (value.trim() ? value.trim().split(/\s+/).length : 0)
        else result = "Jumlah baris: " + value.split("\n").length
        return m.reply("⌜ TEXT TOOL • " + mode.toUpperCase() + " ⌟\n\n" + result)
      }

      if (cmd === "textcard") {
        if (!args) return m.reply("Masukkan teks.\nContoh: " + usedPrefix + command + " DAFZZ BOT")
        if ([...args].length > 700) throw new Error("Teks kartu maksimal 700 karakter.")
        await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
        const lines = wrapText(args, 31, 12)
        const lineHeight = 58
        const blockHeight = lines.length * lineHeight
        const startY = Math.round((1080 - blockHeight) / 2) + 24
        const textNodes = lines.map((line, i) =>
          '<text x="540" y="' + (startY + i * lineHeight) + '" text-anchor="middle" font-family="Arial,sans-serif" font-size="42" font-weight="700" fill="#F8FAFC">' + xml(line) + '</text>'
        ).join("")
        const svg = Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">' +
          '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#312e81"/></linearGradient><linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>' +
          '<rect width="1080" height="1080" fill="url(#bg)"/><circle cx="120" cy="140" r="220" fill="#38bdf8" opacity=".08"/><circle cx="980" cy="920" r="260" fill="#a78bfa" opacity=".10"/>' +
          '<rect x="70" y="70" width="940" height="940" rx="42" fill="none" stroke="url(#line)" stroke-width="4"/>' +
          '<rect x="130" y="220" width="820" height="' + Math.max(300, blockHeight + 150) + '" rx="32" fill="#ffffff" opacity=".07"/>' +
          '<text x="540" y="160" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="700" letter-spacing="8" fill="#93c5fd">DAFZZ • TEXT CARD</text>' +
          textNodes +
          '<text x="540" y="930" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#cbd5e1">Generated locally • DAFZZ BOT</text></svg>'
        )
        const output = await sharp(svg).png({ compressionLevel: 9 }).toBuffer()
        await sendImage(conn, m, output, "image/png", "⌜ TEXT CARD • LOCAL RENDER ⌟\nDibuat tanpa API eksternal.")
        await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
        return
      }

      const { input, image, meta } = await getImage(m)
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })

      if (cmd === "imginfo") {
        const info = meta
        const pixels = (info.width || 0) * (info.height || 0)
        const details =
          "⌜ IMAGE INFO • SHARP ⌟\n\n" +
          "Format: " + String(info.format || "unknown").toUpperCase() + "\n" +
          "Dimensi: " + info.width + " × " + info.height + " px\n" +
          "Total pixel: " + pixels.toLocaleString("id-ID") + "\n" +
          "Ukuran: " + formatBytes(input.length) + "\n" +
          "Color space: " + (info.space || "-") + "\n" +
          "Channel: " + (info.channels || "-") + "\n" +
          "Transparansi: " + (info.hasAlpha ? "Ya" : "Tidak") + "\n" +
          "Orientasi EXIF: " + (info.orientation || "normal") + "\n" +
          "Engine: Sharp • lokal"
        await m.reply(details)
      } else if (cmd === "resizeimg") {
        const match = args.match(/^(\d{1,5})\s*[x, ]\s*(\d{1,5})(?:\s+(inside|contain|cover|fill))?$/i)
        if (!match) throw new Error("Format: " + usedPrefix + command + " 1280x720 [inside|contain|cover|fill]")
        const width = Number(match[1]), height = Number(match[2]), fit = (match[3] || "inside").toLowerCase()
        if (width < 1 || height < 1 || width > 12000 || height > 12000) throw new Error("Ukuran harus 1–12000 px.")
        const format = losslessFormat(meta)
        const output = await encode(image.resize({ width, height, fit, withoutEnlargement: true, kernel: sharp.kernel.lanczos3 }), format).toBuffer()
        const actual = await sharp(output).metadata()
        const mime = format === "jpeg" ? "image/jpeg" : "image/" + format
        await sendImage(conn, m, output, mime, "⌜ RESIZE BERHASIL ⌟\n" + meta.width + "×" + meta.height + " → " + actual.width + "×" + actual.height + " px\nFit: " + fit + " • Lanczos3 • Sharp lokal", "dafzz-resized." + (format === "jpeg" ? "jpg" : format))
      } else if (cmd === "cropimg") {
        const values = args.split(/[x,\s]+/).filter(Boolean).map(Number)
        if (![2, 4].includes(values.length) || values.some(v => !Number.isInteger(v) || v < 0)) throw new Error("Format: " + usedPrefix + command + " lebar,tinggi[,kiri,atas]")
        const [width, height, leftArg, topArg] = values
        if (width < 1 || height < 1 || width > meta.width || height > meta.height) throw new Error("Area crop melebihi dimensi gambar.")
        const left = values.length === 4 ? leftArg : Math.floor((meta.width - width) / 2)
        const top = values.length === 4 ? topArg : Math.floor((meta.height - height) / 2)
        if (left + width > meta.width || top + height > meta.height) throw new Error("Koordinat crop berada di luar gambar.")
        const format = losslessFormat(meta)
        const output = await encode(image.extract({ left, top, width, height }), format).toBuffer()
        const mime = format === "jpeg" ? "image/jpeg" : "image/" + format
        await sendImage(conn, m, output, mime, "⌜ CROP BERHASIL ⌟\nArea: " + width + "×" + height + " px\nPosisi: " + left + "," + top + "\nSharp lokal • kualitas format dipertahankan", "dafzz-crop." + (format === "jpeg" ? "jpg" : format))
      } else if (cmd === "convertimg") {
        const requested = args.toLowerCase().replace(/^\./, "")
        if (!requested) throw new Error("Format: " + usedPrefix + command + " jpg|png|webp|avif")
        const format = outputFormat(requested, meta)
        const output = await encode(image, format).toBuffer()
        const mime = format === "jpeg" ? "image/jpeg" : "image/" + format
        await sendImage(conn, m, output, mime, "⌜ KONVERSI BERHASIL ⌟\n" + String(meta.format).toUpperCase() + " → " + format.toUpperCase() + "\nDimensi tetap: " + meta.width + "×" + meta.height + "\nSharp lokal • kualitas tinggi", "dafzz-converted." + (format === "jpeg" ? "jpg" : format))
      }

      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[IMAGE PROCESSOR]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Proses gagal: " + (error?.message || error))
    }
  }

  handler.help = [
    "resizeimg <lebar>x<tinggi> [fit] (reply gambar)",
    "cropimg <lebar>,<tinggi>[,kiri,atas] (reply gambar)",
    "convertimg <jpg|png|webp|avif> (reply gambar)",
    "imginfo (reply gambar)",
    "texttool <upper|lower|title|reverse|trim|length|words|lines> <teks>",
    "textcard <teks>"
  ]
  handler.tags = ["tools"]
  handler.command = /^(resizeimg|cropimg|convertimg|imginfo|texttool|textcard)$/i
  handler.limit = 1
  return handler
})
