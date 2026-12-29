// maker/fakelobbyff — generator lokal memakai package fake-ff yang sudah digunakan oleh .fakeff
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["fakelobbyff"],
  "category": "maker",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Membuat gambar Free Fire lobby secara lokal",
  "usage": ".fakelobbyff <nama>|<lobby 1-30>"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/maker/fakelobbyff", __meta, async function () {
  let generateFF
  const getGenerator = () => {
    if (!generateFF) {
      const mod = require("fake-ff")
      generateFF = mod.default || mod
      if (typeof generateFF !== "function") throw new Error("Package fake-ff tidak menyediakan generator yang valid.")
    }
    return generateFF
  }
  const fs = require("fs")
  const path = require("path")

  let handler = async (m, { conn, text, usedPrefix, command }) => {
    const input = String(text || "").trim()
    if (!input) {
      return m.reply(
        `[game] *FAKE LOBBY FREE FIRE*\n\n` +
        `Cara penggunaan:\n${usedPrefix + command} <nama>|<lobby 1-30>\n\n` +
        `Contoh:\n${usedPrefix + command} DAFZZ BOT|3\n\n` +
        `Lobby dikosongkan = dipilih secara acak.`
      )
    }

    const [nameInput, lobbyInput] = input.split("|")
    const nama = (nameInput || "").trim()
    const lobby = lobbyInput && lobbyInput.trim()
      ? Number.parseInt(lobbyInput.trim(), 10)
      : Math.floor(Math.random() * 30) + 1

    if (!nama) return m.reply("✕ Nama tidak boleh kosong.")
    if (!Number.isInteger(lobby) || lobby < 1 || lobby > 30) {
      return m.reply("✕ Lobby harus berupa angka 1 sampai 30.")
    }

    let generatedPath = null
    await conn.sendMessage(m.chat, { react: { text: "[wait]", key: m.key } }).catch(() => null)

    try {
      const result = await getGenerator()({ username: nama, lobby })
      if (!result || !result.result) throw new Error("Generator tidak mengembalikan file gambar.")

      generatedPath = path.resolve(result.result)
      if (!fs.existsSync(generatedPath)) throw new Error("File hasil render tidak ditemukan.")

      const buffer = fs.readFileSync(generatedPath)
      if (!buffer.length) throw new Error("File hasil render kosong.")

      await conn.sendMessage(m.chat, {
        image: buffer,
        caption:
          `*— FAKE FF LOBBY —*\n\n` +
          `❀ Username : ${nama}\n` +
          `❀ Lobby ID : #${lobby}\n\n` +
          `✦ Generated locally by DAFZZ BOT`
      }, { quoted: m })

      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } }).catch(() => null)
    } catch (e) {
      console.error("[FAKELOBBYFF LOCAL ERROR]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => null)
      return m.reply(`✕ Gagal membuat fake lobby lokal: ${e.message || e}`)
    } finally {
      if (generatedPath && fs.existsSync(generatedPath)) {
        try { fs.unlinkSync(generatedPath) } catch {}
        const generatedDir = path.dirname(generatedPath)
        try {
          if (fs.existsSync(generatedDir) && fs.readdirSync(generatedDir).length === 0) {
            fs.rmdirSync(generatedDir)
          }
        } catch {}
      }
    }
  }

  handler.help = ["fakelobbyff <nama>|<lobby>"]
  handler.tags = ["maker"]
  handler.command = /^fakelobbyff$/i
  handler.limit = true
  return handler
})
