// DAFZZ BOT — Local watermark-region inpainting with LaMa ONNX
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["removewm", "hapuswm", "nowm"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  cooldown: 30,
  desc: "Inpainting lokal untuk area gambar yang ditentukan pengguna.",
  usage: ".removewm x,y,w,h (reply gambar; nilai dalam persen)"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/removewm", __meta, async function () {
  const fs = require("fs")
  const path = require("path")
  const os = require("os")
  const crypto = require("crypto")
  const sharp = require("sharp")

  const MODEL_URL = "https://huggingface.co/othytenk/lama-int4-int8/resolve/main/lama_int4_int8_r4.onnx"
  const MODEL_SHA256 = "4e3b78a253eb4abf21896811c928ffa91214b916e5d6ced24cecdd7999b4aaa1"
  const MODEL_PATH = path.join(process.cwd(), "models", "lama_int4_int8_r4.onnx")
  let sessionPromise

  async function ensureModel() {
    await fs.promises.mkdir(path.dirname(MODEL_PATH), { recursive: true })
    let valid = false
    try {
      const existing = await fs.promises.readFile(MODEL_PATH)
      valid = crypto.createHash("sha256").update(existing).digest("hex") === MODEL_SHA256
    } catch {}
    if (!valid) {
      const response = await fetch(MODEL_URL, { signal: AbortSignal.timeout(180000) })
      if (!response.ok) throw new Error("Model LaMa gagal diunduh: HTTP " + response.status)
      const buffer = Buffer.from(await response.arrayBuffer())
      const hash = crypto.createHash("sha256").update(buffer).digest("hex")
      if (hash !== MODEL_SHA256) throw new Error("Checksum model tidak cocok; file model ditolak.")
      await fs.promises.writeFile(MODEL_PATH, buffer)
    }
  }

  async function getSession() {
    if (!sessionPromise) {
      sessionPromise = (async () => {
        await ensureModel()
        const ortModule = await import("onnxruntime-web")
        const ort = ortModule.default || ortModule
        ort.env.wasm.numThreads = 1
        ort.env.wasm.proxy = false
        const model = await fs.promises.readFile(MODEL_PATH)
        return { ort, session: await ort.InferenceSession.create(model, {
          executionProviders: ["wasm"],
          extra: { session: { disable_quant_qdq: "1" } }
        }) }
      })().catch((error) => {
        sessionPromise = null
        throw error
      })
    }
    return sessionPromise
  }

  function parseMask(text) {
    const values = String(text || "").split(",").map((v) => Number(v.trim()))
    if (values.length !== 4 || values.some((v) => !Number.isFinite(v))) {
      throw new Error("Format area salah. Gunakan x,y,width,height dalam persen, contoh: 75,85,20,10.")
    }
    const [x, y, width, height] = values
    if (x < 0 || y < 0 || width < 1 || height < 1 || x > 99 || y > 99 || x + width > 100 || y + height > 100) {
      throw new Error("Koordinat harus berada dalam rentang 0–100 dan area tidak boleh keluar dari gambar.")
    }
    return { x, y, width, height }
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const q = m.quoted || m
    const info = q.msg || q
    const mime = String(info.mimetype || "").toLowerCase()
    if (!mime.startsWith("image/")) {
      return m.reply(
        "⌜ REMOVE WM • LOCAL INPAINT ⌟\n\n" +
        "Reply gambar lalu tentukan area yang ingin diperbaiki:\n" +
        usedPrefix + command + " 75,85,20,10\n\n" +
        "Format: x,y,lebar,tinggi (persen dari ukuran gambar).\n" +
        "Contoh tersebut memilih area kanan bawah. Model lokal akan mengisi area berdasarkan konteks sekitarnya.\n" +
        "Gunakan hanya pada gambar milik sendiri atau yang kamu punya izin untuk edit."
      )
    }

    try {
      const mask = parseMask(text)
      const freeMemory = os.freemem()
      const currentRss = process.memoryUsage().rss
      if (freeMemory < 500 * 1024 * 1024 || currentRss > 280 * 1024 * 1024) {
        throw new Error("RAM belum cukup aman untuk model lokal. Coba saat RAM bebas minimal 500 MB dan penggunaan proses bot di bawah 280 MB.")
      }

      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const input = await q.download()
      if (!input?.length) throw new Error("Gambar tidak berhasil diunduh.")
      if (input.length > 12 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 12 MB untuk proses lokal.")

      await m.reply("◌ Memuat model LaMa lokal. Pemakaian pertama mengunduh model sekitar 37 MB; proses berikutnya memakai file yang tersimpan.")
      const base = await sharp(input, { limitInputPixels: 24000000 }).rotate().png().toBuffer()
      const meta = await sharp(base).metadata()
      if (!meta.width || !meta.height) throw new Error("Dimensi gambar tidak valid.")

      const scale = Math.min(512 / meta.width, 512 / meta.height)
      const scaledWidth = Math.max(1, Math.round(meta.width * scale))
      const scaledHeight = Math.max(1, Math.round(meta.height * scale))
      const offsetX = Math.floor((512 - scaledWidth) / 2)
      const offsetY = Math.floor((512 - scaledHeight) / 2)
      const resized = await sharp(base).removeAlpha()
        .resize(scaledWidth, scaledHeight, { fit: "fill" })
        .extend({
          left: offsetX,
          right: 512 - scaledWidth - offsetX,
          top: offsetY,
          bottom: 512 - scaledHeight - offsetY,
          background: { r: 255, g: 255, b: 255 }
        })
        .raw()
        .toBuffer()
      const imageTensor = new Float32Array(3 * 512 * 512)
      const maskTensor = new Float32Array(512 * 512)
      const x0 = offsetX + Math.floor(mask.x / 100 * scaledWidth)
      const y0 = offsetY + Math.floor(mask.y / 100 * scaledHeight)
      const x1 = Math.max(x0 + 1, offsetX + Math.ceil((mask.x + mask.width) / 100 * scaledWidth))
      const y1 = Math.max(y0 + 1, offsetY + Math.ceil((mask.y + mask.height) / 100 * scaledHeight))

      for (let y = 0; y < 512; y++) {
        for (let x = 0; x < 512; x++) {
          const pixel = y * 512 + x
          imageTensor[pixel] = resized[pixel * 3] / 255
          imageTensor[512 * 512 + pixel] = resized[pixel * 3 + 1] / 255
          imageTensor[2 * 512 * 512 + pixel] = resized[pixel * 3 + 2] / 255
          if (x >= x0 && x < x1 && y >= y0 && y < y1) maskTensor[pixel] = 1
        }
      }

      const loaded = await getSession()
      const inputNames = loaded.session.inputNames
      const outputName = loaded.session.outputNames[0]
      const result = await loaded.session.run({
        [inputNames[0]]: new loaded.ort.Tensor("float32", imageTensor, [1, 3, 512, 512]),
        [inputNames[1]]: new loaded.ort.Tensor("float32", maskTensor, [1, 1, 512, 512])
      })
      const prediction = result[outputName]?.data
      if (!prediction || prediction.length < 3 * 512 * 512) throw new Error("Model tidak menghasilkan gambar yang valid.")

      const rgba = Buffer.alloc(512 * 512 * 4)
      for (let i = 0; i < 512 * 512; i++) {
        rgba[i * 4] = Math.max(0, Math.min(255, Math.round(prediction[i])))
        rgba[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(prediction[512 * 512 + i])))
        rgba[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(prediction[2 * 512 * 512 + i])))
        rgba[i * 4 + 3] = maskTensor[i] ? 255 : 0
      }

      const overlay = await sharp(rgba, { raw: { width: 512, height: 512, channels: 4 } })
        .extract({ left: offsetX, top: offsetY, width: scaledWidth, height: scaledHeight })
        .resize(meta.width, meta.height, { fit: "fill" })
        .png()
        .toBuffer()
      const output = await sharp(base).flatten({ background: "#ffffff" })
        .composite([{ input: overlay }])
        .jpeg({ quality: 90 })
        .toBuffer()

      await conn.sendMessage(m.chat, {
        image: output,
        mimetype: "image/jpeg",
        caption:
          "⌜ REMOVE WM • LOCAL INPAINT ⌟\n\n" +
          "Area: " + [mask.x, mask.y, mask.width, mask.height].join(",") + "%\n" +
          "Model: LaMa ONNX • WASM CPU\n" +
          "Proses dilakukan lokal tanpa VXAPI."
      }, { quoted: m })
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[REMOVEWM LOCAL]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ RemoveWM gagal: " + (error?.message || error))
    }
  }

  handler.help = ["removewm x,y,w,h (reply gambar; persen)"]
  handler.tags = ["tools"]
  handler.command = /^(removewm|hapuswm|nowm)$/i
  handler.limit = 1
  return handler
})
