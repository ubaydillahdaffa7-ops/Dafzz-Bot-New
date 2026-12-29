// ai/manus — OpenRouter text assistant
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["manus", "manusai"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Asisten AI melalui OpenRouter",
  "usage": ".manus <teks>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/manus", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/manus.js"
  const __vxExports = {}
  const openRouterChat = require("../../lib/openrouter")
  let handler = async (m, { conn, usedPrefix, command, text }) => {
    try {
      if (!text) return m.reply(`[!] Masukkan pertanyaan untuk Manus AI!\\nContoh: ${usedPrefix + command} halo, siapa kamu?`)
      await conn.sendMessage(m.chat, { react: { text: "⌛", key: m.key } })
      const resultText = await openRouterChat(text, { systemPrompt: "Kamu adalah asisten AI serbaguna. Bantu pengguna menyelesaikan tugas secara runtut dan jujur tentang batas kemampuanmu.", maxTokens: 2200 })
      await m.reply(resultText)
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[MANUS AI]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      await m.reply("✕ Error: " + (e.message || e))
    }
  }
  handler.help = ["manus <teks>"]
  handler.tags = ["ai"]
  handler.command = ["manus", "manusai"]
  handler.limit = true
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault })
  for (const k of ["before", "all"]) { if (typeof __vxExports[k] === "function" && typeof __vxDefault === "function" && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
