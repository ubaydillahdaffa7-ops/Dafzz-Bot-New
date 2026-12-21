// ═══════════════════════════════════════════════════════════
// plugins/ai.js • .ai (chat) dan .imagine (gambar)
// Tanpa apiKey -> Pollinations (gratis). Dengan apiKey -> API kompatibel OpenAI.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { fetchJson, getBuffer } from '../lib/myfunc.js'

async function askAI(prompt) {
  const ai = config.ai

  if (ai.apiKey) {
    const json = await fetchJson(`${ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      timeout: 60000,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.apiKey}` },
      body: JSON.stringify({
        model: ai.model,
        messages: [
          { role: 'system', content: ai.system },
          { role: 'user', content: prompt }
        ]
      })
    })
    const out = json.choices?.[0]?.message?.content
    if (!out) throw new Error('AI tidak memberi jawaban')
    return out.trim()
  }

  const url = `${ai.textUrl}${encodeURIComponent(prompt)}?system=${encodeURIComponent(ai.system)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!res.ok) throw new Error(`Layanan AI gratis sedang bermasalah (HTTP ${res.status}). Isi config.ai.apiKey untuk memakai API sendiri.`)
  return (await res.text()).trim()
}

export default [
  {
    name: 'ai',
    alias: ['ask', 'gpt', 'chatgpt'],
    category: 'ai',
    desc: 'Tanya jawab dengan AI',
    usage: '<pertanyaan>',
    needsText: true,
    run: async ({ m, text }) => {
      const prompt = text || m.quoted?.text
      await m.react('◈')
      const answer = await askAI(prompt)
      await m.reply(`> ◈ *ᴅɪɴᴏ ᴀɪ*\n\n${answer}`)
    }
  },
  {
    name: 'imagine',
    alias: ['img', 'text2img'],
    category: 'ai',
    desc: 'Buat gambar dari teks',
    usage: '<deskripsi gambar>',
    needsText: true,
    run: async ({ sock, m, text }) => {
      await m.reply(config.msg.wait)
      const seed = Math.floor(Math.random() * 1e6)
      const url = `${config.ai.imageUrl}${encodeURIComponent(text)}?width=1024&height=1024&nologo=true&seed=${seed}`
      const buffer = await getBuffer(url, { timeout: 90000 })
      await sock.sendMessage(
        m.chat,
        { image: buffer, caption: `> ◈ *ᴀɪ ɪᴍᴀɢᴇ*\n\n▸ *Prompt* : ${text.slice(0, 200)}` },
        { quoted: m.raw }
      )
    }
  }
]
