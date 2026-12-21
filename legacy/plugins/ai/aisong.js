// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
  const BASE_URL = 'https://aisong.io'
  const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
  }
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
  const busy = new Set()

  async function request(url, options = {}) {
    const res = await fetch(url, { ...options, headers: { ...HEADERS, ...options.headers } })
    if (!res.ok) throw new Error(`HTTP Error: ${res.status}`)
    return res
  }

  function getCookies(response) {
    if (typeof response.headers.getSetCookie === 'function') return response.headers.getSetCookie()
    const cookie = response.headers.get('set-cookie')
    return cookie ? [cookie] : []
  }

  async function getShowcase(locale = 'id') {
    const res = await request(`${BASE_URL}/${locale}`)
    const html = await res.text()
    const match = html.match(/\\"showcase\\":\{[\s\S]*?\\"items\\":(\[[\s\S]*?\]),\\"grid\\"/)
    if (!match) throw new Error('Gagal mengekstrak showcase data')
    const items = JSON.parse(match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'))
    return {
      total: items.length,
      data: items.map(item => ({
        title: item.title,
        description: item.description,
        badge: item.label || null,
        thumbnail: item.image_url ? (item.image_url.startsWith('http') ? item.image_url : `${BASE_URL}${item.image_url}`) : null,
        audio_url: item.music_url
      }))
    }
  }

  async function getCommunity() {
    const res = await request(`${BASE_URL}/community`, { headers: { RSC: '1' } })
    const html = await res.text()
    const match = html.match(/"musics":(\[\{"id":[\s\S]*?\}\]),"totalPosts"/)
    if (!match) throw new Error('Gagal mengekstrak community musics')
    const musics = JSON.parse(match[1])
    return {
      total: musics.length,
      data: musics.map(m => ({
        id: m.music_id || m.id,
        title: m.title,
        prompt: m.prompt,
        duration: m.duration,
        tags: m.tags || [],
        is_instrumental: Boolean(m.is_instrumental),
        audio_url: m.audio_url,
        image_url: m.image_url,
        likes: m.likes_count,
        plays: m.plays_count,
        model: m.metadata?.suno_model || null,
        created_at: m.created_at
      }))
    }
  }

  async function getDetail(idOrUrl) {
    let id = String(idOrUrl).trim()
    if (id.includes('/')) id = id.split('/').filter(Boolean).pop()
    const url = `${BASE_URL}/music/${id}`
    const res = await request(url, { headers: { RSC: '1' } })
    const html = await res.text()

    const audioMatch = html.match(/audioUrl":"([^"]+)"/)
    const artistMatch = html.match(/artist":"([^"]+)"/)
    const coverMatch = html.match(/coverImage":"([^"]+)"/)
    const durationMatch = html.match(/duration\\\\":\\\\"PT([^"\\\\]+)\\\\"/)
    const titleMatch = html.match(/MusicRecording[\\",\s]+name[\\":\s]+([^\\",]+)/)

    return {
      id,
      url,
      title: titleMatch?.[1] || null,
      artist: artistMatch?.[1] || null,
      duration: durationMatch?.[1] || null,
      cover_image: coverMatch?.[1] || null,
      audio_url: audioMatch?.[1] || `https://r2.aisong.io/audio/${id}.mp3`
    }
  }

  async function createAutoSession() {
    const gres = await fetch('https://api.guerrillamail.com/ajax.php?f=get_email_address', { headers: HEADERS })
    if (!gres.ok) throw new Error('Gagal mengakses Guerrilla Mail')
    const gdata = await gres.json()
    const email = gdata.email_addr
    const sidToken = gdata.sid_token
    if (!email || !sidToken) throw new Error('Gagal membuat email sementara')

    const sres = await request(`${BASE_URL}/api/auth/send-verification-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    })
    const sjson = await sres.json()
    if (!sjson.ok) throw new Error(sjson.msg || 'Gagal mengirim kode OTP')

    let otpCode = null
    for (let i = 0; i < 15; i++) {
      await sleep(2500)
      const mres = await fetch(`https://api.guerrillamail.com/ajax.php?f=check_email&seq=1&sid_token=${encodeURIComponent(sidToken)}`, { headers: HEADERS })
      if (!mres.ok) continue
      const mdata = await mres.json()
      for (const mail of mdata.list || []) {
        const match = `${mail.mail_subject || ''} ${mail.mail_excerpt || mail.mail_body || ''}`.match(/\b(\d{6})\b/)
        if (match) { otpCode = match[1]; break }
      }
      if (otpCode) break
    }
    if (!otpCode) throw new Error('Timeout: Gagal menerima kode OTP')

    const csrfRes = await fetch(`${BASE_URL}/api/auth/csrf`, { headers: HEADERS })
    if (!csrfRes.ok) throw new Error('Gagal mengambil CSRF token')
    const csrfToken = (await csrfRes.json()).csrfToken
    if (!csrfToken) throw new Error('CSRF token tidak ditemukan')
    const csrfCookies = getCookies(csrfRes).map(c => c.split(';')[0]).join('; ')

    const signinRes = await fetch(`${BASE_URL}/api/auth/callback/verification-code`, {
      method: 'POST',
      headers: { ...HEADERS, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: csrfCookies },
      body: new URLSearchParams({ email, code: otpCode, csrfToken, callbackUrl: BASE_URL, json: 'true' }),
      redirect: 'manual'
    })
    const sessionToken = getCookies(signinRes).map(c => c.split(';')[0]).find(c => /session-token/i.test(c))
    if (!sessionToken) throw new Error(`Gagal memperoleh session token. HTTP ${signinRes.status}`)
    return sessionToken
  }

  async function generateMusic(prompt, title = 'AI Song', tags = 'pop, acoustic', isInstrumental = false) {
    if (!prompt?.trim()) throw new Error('Prompt wajib diisi')
    const sessionCookie = await createAutoSession()

    const genRes = await request(`${BASE_URL}/api/v2/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ inputType: '10', prompt, title, tags, makeInstrumental: Boolean(isInstrumental), mvVersion: 'chirp-v6.0' })
    })
    const genData = await genRes.json()
    if (genData.code !== 200 || !genData.data?.taskBatchId) throw new Error(genData.msg || 'Gagal membuat task generate musik')

    const batchId = genData.data.taskBatchId
    let resultItems = []
    for (let i = 0; i < 30; i++) {
      await sleep(4000)
      const stateRes = await request(`${BASE_URL}/api/v2/task-state?taskBatchId=${encodeURIComponent(batchId)}`, { headers: { Cookie: sessionCookie } })
      const stateJson = await stateRes.json()
      if (stateJson.code === 200 && stateJson.data?.taskStatus === 'finished') { resultItems = stateJson.data.items || []; break }
      if (['failed', 'error'].includes(String(stateJson.data?.taskStatus).toLowerCase())) throw new Error('Generate musik gagal diproses')
    }
    if (!resultItems.length) throw new Error('Timeout: Musik masih dalam antrean proses pembuatan')

    return {
      task_batch_id: batchId,
      tracks: resultItems.map(item => {
        const audioUrl = item.audioUrl || ''
        let directUrl = audioUrl
        try { if (audioUrl.includes('url=')) directUrl = decodeURIComponent(audioUrl.split('url=')[1].split('&')[0]) } catch {}
        return {
          id: item.id,
          title: item.title,
          model: item.sunoModel || item.modelName,
          duration: item.duration,
          tags: item.tags,
          prompt: item.prompt,
          image_url: item.imageUrl,
          audio_stream_url: audioUrl.startsWith('/api') ? `${BASE_URL}${audioUrl}` : audioUrl,
          direct_m4a_url: directUrl
        }
      })
    }
  }

  const react = (sock, m, text) => sock.sendMessage(m.chat, { react: { text, key: m.key } }).catch(() => null)

  let handler = async (m, { sock, text, reply, prefix, command }) => {
    const P = prefix || '.'
    const args = String(text || '').trim()

    if (!args) {
      return reply(
`🎵 *AISONG MUSIC*

*Perintah*
• ${P}${command} — showcase musik
• ${P}${command} community — musik komunitas
• ${P}${command} <ID/URL> — detail dan download lagu
• ${P}${command} generate <prompt>|<judul>|<tags>|<instrumental> — buat lagu AI

*Contoh generate*
${P}${command} generate Lagu santai akustik|Secangkir Kopi|acoustic pop
${P}${command} generate Musik instrumental piano|Morning|piano|true`)
    }

    try {
      if (/^(generate|create)(?:\s|$)/i.test(args)) {
        const values = args.replace(/^(generate|create)\s*/i, '').trim().split('|').map(v => v.trim())
        const prompt = values[0]
        const title = values[1] || 'AI Song'
        const tags = values[2] || 'pop, acoustic'
        const instrumental = values[3]?.toLowerCase() === 'true'
        if (!prompt) return reply(`Contoh:\n${P}${command} generate Lagu santai akustik|Secangkir Kopi|acoustic pop`)
        if (busy.has(m.chat)) return reply('⏳ Masih ada lagu yang sedang dibuat di chat ini. Tunggu sampai selesai.')

        busy.add(m.chat)
        try {
          await reply(`🎼 *AI MUSIC GENERATOR*\n\n• Prompt: ${prompt}\n• Judul: ${title}\n• Tags: ${tags}\n• Instrumental: ${instrumental ? 'Ya' : 'Tidak'}\n\n_Membuat sesi dan memproses lagu. Biasanya 1-3 menit, mohon tunggu._`)
          const result = await generateMusic(prompt, title, tags, instrumental)
          const track = result.tracks?.[0]
          if (!track) throw new Error('Tidak ada audio yang berhasil dibuat')
          const audioUrl = track.direct_m4a_url || track.audio_stream_url
          if (!audioUrl) throw new Error('URL audio tidak ditemukan')

          await reply(`✅ *Musik berhasil dibuat*\n\n🎵 ${track.title || title}\n🎤 ${prompt}\n🏷️ ${tags}`)
          await sock.sendMessage(m.chat, { audio: { url: audioUrl }, mimetype: 'audio/mp4', fileName: `${track.title || title}.m4a`, ptt: false }, { quoted: m })
        } finally {
          busy.delete(m.chat)
        }
        return
      }

      await react(sock, m, '⏳')

      if (/^(showcase|id)$/i.test(args)) {
        const result = await getShowcase('id')
        let caption = `🎵 *AISONG SHOWCASE*\nTotal musik: ${result.total}\n\n`
        for (const [i, item] of result.data.slice(0, 15).entries()) {
          caption += `*${i + 1}. ${item.title || 'Unknown'}*\n${item.description || '-'}\n`
          if (item.audio_url) caption += `Audio: ${item.audio_url}\n`
          caption += '\n'
        }
        await react(sock, m, '✅')
        return reply(caption)
      }

      if (/^(community|feed)$/i.test(args)) {
        const result = await getCommunity()
        let caption = `🎶 *AISONG COMMUNITY*\nTotal musik: ${result.total}\n\n`
        for (const [i, item] of result.data.slice(0, 15).entries()) {
          caption += `*${i + 1}. ${item.title || 'Unknown'}*\nID: ${item.id}\nDurasi: ${item.duration || '-'}\nLikes: ${item.likes || 0} | Plays: ${item.plays || 0}\nModel: ${item.model || '-'}\n\n`
        }
        await react(sock, m, '✅')
        return reply(caption)
      }

      const result = await getDetail(args)
      const caption = `🎵 *AISONG MUSIC DETAIL*\n\n• Judul: ${result.title || '-'}\n• Artis: ${result.artist || '-'}\n• Durasi: ${result.duration || '-'}\n• ID: ${result.id}\n• URL: ${result.url}`
      if (result.cover_image) await sock.sendMessage(m.chat, { image: { url: result.cover_image }, caption }, { quoted: m })
      else await reply(caption)
      if (result.audio_url) {
        await sock.sendMessage(m.chat, { audio: { url: result.audio_url }, mimetype: 'audio/mpeg', fileName: `${result.title || 'AISong'}.mp3`, ptt: false }, { quoted: m })
      }
      await react(sock, m, '✅')
    } catch (e) {
      console.error('[AISONG ERROR]', e)
      await react(sock, m, '❌')
      return reply(`❌ *AISONG ERROR*\n\n${e?.message || 'Terjadi kesalahan saat memproses musik.'}`)
    }
  }

  handler.command = ['aisong']
  handler.help = ['aisong', 'aisong community', 'aisong <id/url>', 'aisong generate <prompt>|<judul>|<tags>|<instrumental>']
  handler.tags = ['ai']

  handler.native = true
  return handler
}

rbRegister("ai/aisong", feature)

let handler = (m, ctx) => rbRun("ai/aisong", m, ctx)

handler.command = ['aisong']
handler.help = ['aisong', 'aisong community', 'aisong <id/url>', 'aisong generate <prompt>|<judul>|<tags>|<instrumental>']
handler.tags = ['ai']

export default handler
