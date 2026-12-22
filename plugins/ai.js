// ═══════════════════════════════════════════════════════════
// plugins/ai.js • .ai (chat) dan .imagine (gambar)
// Pollinations memakai secret key dari .env; provider OpenAI-compatible tetap tersedia sebagai alternatif.
// ═══════════════════════════════════════════════════════════
import config from '../config.js'
import { getBuffer } from '../lib/myfunc.js'

async function readApiError(res) {
  const raw = await res.text().catch(() => '')
  let detail = ''
  try {
    const body = JSON.parse(raw)
    detail = body.error?.message || body.message || body.error || ''
  } catch {
    detail = raw
  }
  return String(detail || `HTTP ${res.status}`).replace(/\s+/g, ' ').slice(0, 220)
}

async function askAI(prompt) {
  const ai = config.ai

  // Mode API key tetap kompatibel dengan OpenAI dan provider lain.
  if (ai.apiKey && !ai.pollinationsApiKey) {
    const res = await fetch(`${ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.apiKey}` },
      body: JSON.stringify({
        model: ai.model,
        messages: [
          { role: 'system', content: ai.system },
          { role: 'user', content: prompt }
        ]
      })
    })
    if (!res.ok) throw new Error(`API AI gagal (${res.status}): ${await readApiError(res)}`)
    const json = await res.json()
    const out = json.choices?.[0]?.message?.content
    if (!out) throw new Error('AI tidak memberi jawaban')
    return String(out).trim()
  }

  // Pollinations memakai secret key dari .env melalui Authorization Bearer.
  const modernUrl = `${ai.pollinationsBaseUrl.replace(/\/$/, '')}/chat/completions`
  if (ai.pollinationsApiKey) {
    const res = await fetch(modernUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(60000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.pollinationsApiKey}`
      },
      body: JSON.stringify({
        model: ai.pollinationsModel,
        messages: [
          { role: 'system', content: ai.system },
          { role: 'user', content: prompt }
        ]
      })
    })
    if (!res.ok) throw new Error(`Pollinations API gagal (${res.status}): ${await readApiError(res)}`)
    const json = await res.json()
    const out = json.choices?.[0]?.message?.content
    if (!out) throw new Error('Pollinations API tidak mengirim jawaban.')
    return String(out).trim()
  }

  // Kompatibilitas lama tanpa key: coba endpoint baru lalu endpoint teks klasik.
  let modern
  let modernError
  try {
    modern = await fetch(modernUrl, {
      method: 'POST',
      signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ai.pollinationsModel,
        messages: [
          { role: 'system', content: ai.system },
          { role: 'user', content: prompt }
        ]
      })
    })

    if (modern.ok) {
      const json = await modern.json()
      const out = json.choices?.[0]?.message?.content
      if (out) return String(out).trim()
      throw new Error('Pollinations API baru tidak mengirim jawaban.')
    }
    modernError = await readApiError(modern)
  } catch (error) {
    modernError = error.message
  }
  const legacyUrl = `${ai.textUrl}${encodeURIComponent(prompt)}?system=${encodeURIComponent(ai.system)}`
  let legacy
  try {
    legacy = await fetch(legacyUrl, { signal: AbortSignal.timeout(60000) })
  } catch (error) {
    throw new Error(`Pollinations API baru menolak akses (${modern?.status || 'koneksi'}: ${modernError}); fallback lama gagal: ${error.message}. API teks terbaru memerlukan API key.`)
  }
  if (!legacy.ok) {
    const legacyError = await readApiError(legacy)
    throw new Error(`Pollinations tidak dapat diakses. API baru: HTTP ${modern?.status || 'koneksi'} (${modernError}); endpoint lama: HTTP ${legacy.status} (${legacyError}). API teks terbaru memerlukan API key.`)
  }
  return (await legacy.text()).trim()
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
      await m.reply(`> ◈ *𓆩 ᙃᴀ̷𝖿ᴢᴢ ༒ ᏴϴͲ 𓆪*\n\n${answer}`)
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
