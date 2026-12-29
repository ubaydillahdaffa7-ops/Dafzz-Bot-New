// ai/chatcompletion — OpenRouter
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["chatcompletion"],
  "category": "ai",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Chat AI melalui OpenRouter",
  "usage": ".chatcompletion <teks>"
}
const __vdir = __dirname.split('\\\\').join('/')
module.exports = __vx.plugin("vxnew/ai/chatcompletion", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/chatcompletion.js"
  const __vxDef = (m) => (m && m.__esModule ? m.default : m)
  const __vxExports = {}
  const openRouterChat = require("../../lib/openrouter")
  let handler = async (m, { conn, usedPrefix, command, text }) => {
    try {
      if (!text) return m.reply(`[!] Masukkan pertanyaan/prompt!\\nContoh: ${usedPrefix + command} halo`)
      await conn.sendMessage(m.chat, { react: { text: "⌛", key: m.key } })
      const resultText = await openRouterChat(text, { systemPrompt: "Kamu adalah asisten AI yang menjawab jelas dan akurat dalam bahasa pengguna." })
      await m.reply(resultText)
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[CHATCOMPLETION]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } })
      await m.reply("✕ Error: " + (e.message || e))
    }
  }
  handler.help = ["chatcompletion <teks>"]
  handler.tags = ["ai"]
  handler.command = ["chatcompletion", "openai", "gpt4o"]
  handler.limit = true
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault })
  for (const k of ["before", "all"]) { if (typeof __vxExports[k] === "function" && typeof __vxDefault === "function" && !__vxDefault[k]) __vxDefault[k] = __vxExports[k] }
  return __vxExports
})
