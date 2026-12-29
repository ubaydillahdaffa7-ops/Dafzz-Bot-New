// maker/fakecallios — local renderer using the original WhatsApp call-screen template
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["fakecallios"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat tampilan fake call WhatsApp bergaya iOS secara lokal",
  "usage": ".fakecallios <nama>|<durasi>|bawah (default atas, opsional reply foto)"
}
const __vdir = __dirname
module.exports = __vx.plugin("vxnew/maker/fakecallios", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/fakecallios.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m)
  const __vxExports = {}
  const fs = require("node:fs")
  const path = require("node:path")
  const fetch = __vxDef(require("../../lib/newlib/fetch.js"))

  const ASSET_DIR = path.resolve(__dirname, "../../assets")
  const TEMPLATE = path.join(ASSET_DIR, "fakecall_template.png")
  const FALLBACK_AVATAR = path.join(ASSET_DIR, "wa_default_avatar_grey.jpg")
  const FONT_REGULAR = path.join(ASSET_DIR, "fonts", "SFPRODISPLAYREGULAR.OTF")
  const FONT_SEMIBOLD = path.join(ASSET_DIR, "fonts", "SFPRODISPLAYSEMIBOLD.ttf")

  const escapeXml = (value) => String(value).replace(/[<>&"']/g, (ch) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"
  })[ch])

  async function getAvatarBuffer(m, conn, q) {
    const mime = (q.msg || q).mimetype || ""
    if (/^image\//i.test(mime)) {
      const image = await q.download()
      if (image?.length) return image
    }

    try {
      const who = m.mentionedJid?.[0] || (m.fromMe ? conn.user.jid : m.sender)
      const target = m.quoted?.sender || who
      const ppUrl = await conn.profilePictureUrl(target, "image")
      const response = await fetch(ppUrl)
      const image = Buffer.from(await response.arrayBuffer())
      if (image.length) return image
    } catch {}

    return fs.readFileSync(FALLBACK_AVATAR)
  }

  async function renderFakeCall({ nama, durasi, avatar, posisi }) {
    const sharp = __vxDef(require("sharp"))
    if (!fs.existsSync(TEMPLATE)) throw new Error("Template fakecall_template.png tidak ditemukan.")
    if (!fs.existsSync(FONT_REGULAR) || !fs.existsSync(FONT_SEMIBOLD)) {
      throw new Error("Font SF Pro untuk template tidak ditemukan.")
    }

    const width = 864
    const avatarSize = 416
    const avatarLeft = Math.round((width - avatarSize) / 2)
    const avatarTop = 519

    const mask = Buffer.from(
      '<svg width="416" height="416" viewBox="0 0 416 416" xmlns="http://www.w3.org/2000/svg"><circle cx="208" cy="208" r="208" fill="#fff"/></svg>'
    )
    const avatarCircle = await sharp(avatar)
      .resize(avatarSize, avatarSize, { fit: "cover", position: "attention" })
      .composite([{ input: mask, blend: "dest-in" }])
      .png()
      .toBuffer()

    const regularFont = fs.readFileSync(FONT_REGULAR).toString("base64")
    const semiboldFont = fs.readFileSync(FONT_SEMIBOLD).toString("base64")
    const safeName = escapeXml(nama)
    const safeDuration = escapeXml(durasi)
    const nameSize = Math.max(25, Math.min(42, Math.floor(42 * Math.min(1, 30 / Math.max(1, [...nama].length)))))
    const durationSize = Math.max(22, Math.min(30, Math.floor(30 * Math.min(1, 24 / Math.max(1, [...durasi].length)))))\n    const nameY = posisi === "atas" ? 432 : 982\n    const durationY = posisi === "atas" ? 480 : 1030

    const textOverlay = Buffer.from(`
      <svg width="864" height="1821" viewBox="0 0 864 1821" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style>
            @font-face { font-family: 'SFPro'; src: url(data:font/otf;base64,${regularFont}) format('opentype'); font-weight: 400; }
            @font-face { font-family: 'SFPro'; src: url(data:font/ttf;base64,${semiboldFont}) format('truetype'); font-weight: 600; }
          </style>
        </defs>
        <text x="432" y="${nameY}" text-anchor="middle" dominant-baseline="middle"
          font-family="SFPro, Arial, sans-serif" font-size="${nameSize}" font-weight="600"
          fill="#FFFFFF" stroke="#000000" stroke-opacity=".18" stroke-width="1.2" paint-order="stroke">${safeName}</text>
        <text x="432" y="${durationY}" text-anchor="middle" dominant-baseline="middle"
          font-family="SFPro, Arial, sans-serif" font-size="${durationSize}" font-weight="400"
          fill="#E4E4E4" stroke="#000000" stroke-opacity=".2" stroke-width=".8" paint-order="stroke">${safeDuration}</text>
      </svg>
    `)

    return sharp(TEMPLATE)
      .composite([
        { input: avatarCircle, left: avatarLeft, top: avatarTop },
        { input: textOverlay, left: 0, top: 0 }
      ])
      .png()
      .toBuffer()
  }

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const [namaInput, durasiInput, posisiInput] = String(text || "").split("|")
    const posisi = (posisiInput || "atas").trim().toLowerCase()
    const nama = (namaInput || "").trim()
    const durasi = (durasiInput || "").trim()

    if (!nama || !durasi) {
      return m.reply(
        `Format penggunaan:\n${usedPrefix}${command} Nama Kontak|00:01:23\n${usedPrefix}${command} Nama Kontak|00:01:23|bawah\n\nPosisi default: atas. Balas foto untuk menggunakannya sebagai foto kontak.`
      )
    }
    if (!["atas", "bawah"].includes(posisi)) {
      return m.reply("Posisi teks harus atas atau bawah. Contoh: .fakecallios DAFZZ BOT|00:01:23|bawah")
    }
    if (nama.length > 48 || durasi.length > 24) {
      return m.reply("Nama maksimal 48 karakter dan durasi maksimal 24 karakter.")
    }

    await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } })
    try {
      const q = m.quoted || m
      const avatar = await getAvatarBuffer(m, conn, q)
      const result = await renderFakeCall({ nama, durasi, avatar, posisi })
      await conn.sendMessage(
        m.chat,
        {
          image: result,
          caption: `*FAKE CALL iOS*\n\n✧ Nama: ${nama}\n✧ Durasi: ${durasi}\n✧ Posisi: ${posisi}`
        },
        { quoted: m }
      )
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (error) {
      console.error("[fakecallios]", error)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      await m.reply(`Gagal membuat fake call: ${error.message}`)
    }
  }

  handler.help = ["fakecallios <nama>|<durasi>|bawah (opsional)"]
  handler.tags = ["maker"]
  handler.command = /^fakecallios$/i
  handler.limit = 1

  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => handler })
  return __vxExports
})
