// tts/ttsai — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tts/ttsai.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ttsvoice",
  "command": [
    "ttsvoice"
  ],
  "category": "audio",
  "desc": "Imported from DAFZZ BOT V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tts").split('\\').join('/')
module.exports = __vx.plugin("tts/ttsai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ttsai.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAFZZ BOT\nFitur SC Bot DAFZZ BOT [owner]";
  
  
  const fetch = __vxDef(require("node-fetch"));
  const { "exec": execCallback } = require("child_process");
  const { writeFileSync, unlinkSync, readFileSync } = require("fs");
  const { promisify } = require("util");
  
  const exec = promisify(execCallback)

  // DNS EAI_AGAIN pada shared hosting biasanya sementara; retry request sebelum gagal.
  async function fetchWithRetry(url, options = {}, retries = 3) {
    let lastError
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fetch(url, { timeout: 60000, ...options })
      } catch (error) {
        lastError = error
        const retryable = ['EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH'].includes(error?.code)
        if (!retryable || attempt === retries) throw error
        await new Promise(resolve => setTimeout(resolve, 800 * (2 ** attempt)))
      }
    }
    throw lastError
  }
  
  const AvailableVoices = {
    nahida: 'nahida',
    nami: 'nami',
    ana: 'ana',
    optimus: 'optimus_prime',
    goku: 'goku',
    elon: 'elon_musk',
    mickey: 'mickey_mouse',
    kendrick: 'kendrick_lamar',
    eminem: 'eminem'
  }
  
  const pluginConfig = {
    name: "ttsvoice",
    alias: [],
    category: "tts",
    description: "Imported from DAFZZ BOT V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock, text, prefix, command }) {
      const conn = sock;
      const usedPrefix = prefix || m.prefix || ".";
    let [model, ...rest] = text.split(" ")
    let message = rest.join(" ")
  
    if (!model || !message)
      return m.reply(
  `[bicara] *Cara pakai:*
  ${usedPrefix + command} <model> <teks>
  
  [pin] *Daftar suara:*
  ${Object.keys(AvailableVoices).join(", ")}
  
  Contoh:
  ${usedPrefix + command} nahida halo hilman`
      )
  
    model = model.toLowerCase()
  
    if (!AvailableVoices[model])
      return m.reply(
  `✕ Model tidak ditemukan!
  
  [pin] *List model:* 
  ${Object.keys(AvailableVoices).join(", ")}`)
    
    await m.reply(`[mic] Membuat suara *${model}* ...`)
  
    try {
      // Gunakan endpoint TTS yang juga dipakai command TTS Goku/Elon/Nahida.
      // Endpoint api-faa lama mengembalikan halaman HTML, bukan JSON.
      const api = `https://api.emiliabot.my.id/tools/text-to-speech?text=${encodeURIComponent(message)}`
      const res = await fetchWithRetry(api)
      if (!res.ok) throw new Error(`Provider TTS HTTP ${res.status}`)
      const contentType = res.headers?.get?.('content-type') || ''
      if (contentType && !contentType.includes('json')) {
        const body = (await res.text()).slice(0, 180)
        throw new Error(`Provider TTS tidak mengirim JSON: ${body}`)
      }
      const json = await res.json()
      const voiceKey = AvailableVoices[model]
      const voice = json?.result?.find(v => v?.[voiceKey] && !v?.error)
      const audioUrl = voice?.[voiceKey]
      if (!audioUrl) throw new Error(`Suara ${model} tidak tersedia dari provider.`)

      const audioRes = await fetchWithRetry(audioUrl)
      if (!audioRes.ok) throw new Error(`Gagal mengambil audio TTS (HTTP ${audioRes.status})`)
      const wav = Buffer.from(await audioRes.arrayBuffer())
      if (!wav.length) throw new Error('Provider TTS mengirim audio kosong.')

      const fs = require('fs')
      const path = require('path')
      const tempDir = path.join(process.cwd(), 'temp')
      require('fs').mkdirSync(tempDir, { recursive: true })
      const input = path.join(tempDir, `tts_${model}_${Date.now()}.wav`)
      const output = path.join(tempDir, `tts_${model}_${Date.now()}.opus`)
      try {
        writeFileSync(input, wav)
        await exec(`ffmpeg -y -i "${input}" -c:a libopus -b:a 64k "${output}"`)
        const opus = readFileSync(output)
        await conn.sendMessage(m.chat, {
          audio: opus,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true,
          caption: `[mic] *${voice.voice_name || model}*`
        }, { quoted: m })
      } finally {
        for (const file of [input, output]) {
          try { unlinkSync(file) } catch {}
        }
      }
  
    } catch (e) {
      console.error(e)
      m.reply('✕ Error saat membuat suara TTS.')
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
