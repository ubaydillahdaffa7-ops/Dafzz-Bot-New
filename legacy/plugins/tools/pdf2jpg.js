// DAFZZ BOT — PDF to JPG (local, no VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["pdf2jpg"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Konversi seluruh halaman PDF menjadi JPG secara lokal.",
  usage: ".pdf2jpg (reply PDF) [150|300]"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/pdf2jpg", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/pdf2jpg.js"
  const fs = require("fs")
  const path = require("path")
  const os = require("os")
  const archiver = require("archiver")
  let enginePromise

  async function getEngine() {
    if (!enginePromise) {
      enginePromise = import("@noto-pdf-ts/core").then(async (mod) => {
        const NotoPdf = mod.NotoPdf || mod.default?.NotoPdf
        if (!NotoPdf?.init) throw new Error("API NotoPdf tidak ditemukan pada @noto-pdf-ts/core.")
        return NotoPdf.init()
      }).catch((error) => {
        enginePromise = null
        throw error
      })
    }
    return enginePromise
  }

  function makeZip(pdf, scale) {
    return new Promise(async (resolve, reject) => {
      const archive = archiver("zip", { zlib: { level: 6 } })
      const chunks = []
      archive.on("data", (chunk) => chunks.push(chunk))
      archive.on("error", reject)
      archive.on("warning", (error) => {
        if (error.code !== "ENOENT") reject(error)
      })
      archive.on("end", () => resolve(Buffer.concat(chunks)))

      try {
        let count = 0
        for await (const page of pdf.renderPages({ format: "jpeg", scale })) {
          count++
          const pageNo = String(page.pageNumber || count).padStart(3, "0")
          archive.append(Buffer.from(page.buffer), { name: "page-" + pageNo + ".jpg" })
        }
        if (!count) throw new Error("PDF tidak menghasilkan halaman JPG.")
        await archive.finalize()
      } catch (error) {
        reject(error)
      }
    })
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const mediaInfo = q.msg || q
    const mime = String(mediaInfo.mimetype || "").toLowerCase()
    const fileName = String(mediaInfo.fileName || mediaInfo.filename || "")
    if (!mime.includes("pdf") && !/\.pdf$/i.test(fileName)) {
      return m.reply(
        "⌜ PDF TO JPG LOKAL ⌟\n\n" +
        "Reply file PDF lalu jalankan:\n" +
        usedPrefix + command + " 150\n\n" +
        "DPI: 150 (standar) atau 300 (lebih tajam)."
      )
    }

    let tempDir
    let pdf
    try {
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const media = await q.download()
      if (!media?.length) throw new Error("File PDF tidak berhasil diunduh.")
      if (media.length > 25 * 1024 * 1024) throw new Error("Ukuran PDF maksimal 25 MB.")

      const requestedDpi = Number(String(text || "").trim())
      const dpi = requestedDpi === 300 ? 300 : 150
      const scale = dpi / 72
      tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "dafzz-pdf2jpg-"))
      const inputPath = path.join(tempDir, "input.pdf")
      await fs.promises.writeFile(inputPath, media)

      const engine = await getEngine()
      pdf = await engine.openPdf(inputPath)
      const totalPages = Number(pdf.pageCount || 0)
      if (!totalPages) throw new Error("PDF kosong atau formatnya tidak valid.")
      if (totalPages > 40) throw new Error("PDF memiliki " + totalPages + " halaman. Batas konversi lokal adalah 40 halaman.")

      await m.reply("◌ Mengonversi " + totalPages + " halaman PDF ke JPG (" + dpi + " DPI)...")
      const zipBuffer = await makeZip(pdf, scale)
      const safeName = (fileName || "document.pdf").replace(/[^\w.-]+/g, "_").replace(/\.pdf$/i, "") || "document"

      await conn.sendMessage(m.chat, {
        document: zipBuffer,
        fileName: safeName + "_jpg.zip",
        mimetype: "application/zip",
        caption:
          "⌜ PDF TO JPG SELESAI ⌟\n\n" +
          "Halaman: " + totalPages + "\n" +
          "Resolusi: " + dpi + " DPI\n" +
          "Pemrosesan: lokal • tanpa VXAPI"
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[PDF2JPG LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ PDF2JPG gagal: " + (error?.message || error))
    } finally {
      try { await pdf?.close?.() } catch {}
      if (tempDir) await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }
  }

  handler.help = ["pdf2jpg (reply PDF) [150|300]"]
  handler.tags = ["tools"]
  handler.command = /^(pdf2jpg|pdftojpg)$/i
  handler.limit = 1
  return handler
})
