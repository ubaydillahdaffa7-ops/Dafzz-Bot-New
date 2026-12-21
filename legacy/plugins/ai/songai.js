/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const { getConfig, getDatabase: _getDb } = require('../../settings')
const axios = require('axios')

const API_URL = 'https://my.ponta.dpdns.org/api/ai/generate-song'
const API_KEY = process.env.SONGAI_API_KEY || ''

const pluginConfig = {
    name: 'songai',
    alias: [],
    category: 'ai',
    description: 'Membuat lagu dari teks menggunakan AI Ponta Labs',
    usage: '.songai <prompt> | <judul> | <style> | <gender>',
    example: '.songai Aku berjalan di tepi pantai | Tepi Pantai | pop | female',
    isOwner: false,
    isPremium: true, 
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 1,
    isEnabled: true
}

async function requestSongAPI(payload, retries = 3) {
    for (let i = 0; i < retries; i++) {
        try {
            const res = await axios.post(API_URL, payload, {
                headers: {
                    'Authorization': `Bearer ${API_KEY}`,
                    'Content-Type': 'application/json'
                },
                timeout: 60000,
                family: 4
            });
            return res;
        } catch (error) {
            console.log(`[songai] Percobaan ke-${i + 1} gagal: ${error.message}`);
            
            if (i === retries - 1) throw error;
            
            await new Promise(resolve => setTimeout(resolve, 3000));
        }
    }
}

async function handler(m, { sock }) {
    const text = m.text?.trim()

    if (!text) {
        return m.reply(
            `♪ *AI SONG GENERATOR* ♪\n\n` +
            `Buat lagu keren dari teks menggunakan AI!\n\n` +
            `*Format Command:*\n` +
            `> ${m.prefix}songai <prompt/cerita>\n\n` +
            `*Format Lengkap (Opsional):*\n` +
            `> ${m.prefix}songai <prompt> | <judul> | <style> | <gender>\n\n` +
            `*Contoh 1 (Simpel):*\n` +
            `> ${m.prefix}songai Aku berjalan di tepi pantai\n\n` +
            `*Contoh 2 (Lengkap):*\n` +
            `> ${m.prefix}songai Kisah cinta yang gagal | Hancur | rock | male\n\n` +
            `_Style yang tersedia: pop, rock, acoustic, r&b, dll._\n` +
            `_Gender: male / female_`
        )
    }

    let prompt = text
    let title = "AI Song"
    let style = "pop"
    let gender = "female"

    if (text.includes('|')) {
        const parts = text.split('|').map(p => p.trim())
        prompt = parts[0] || "Instrumental Music"
        title = parts[1] || "AI Song"
        style = parts[2] || "pop"
        gender = parts[3] || "female"
    }

    await m.react('')
    await m.reply(`◌ *Sedang membuat lagu...*\n\n> Proses ini memakan waktu sekitar 30-60 detik. Mohon tunggu ya!`)

    try {
        const payload = {
            prompt: prompt,
            title: title,
            style: style,
            gender: gender,
            recording: "studio",
            tags: ["ai", style]
        }

        const res = await requestSongAPI(payload)
        const data = res.data

        if (data.status !== 200 || !data.data || data.data.status !== 'Completed') {
            await m.react('✕')
            return m.reply(`✕ *GAGAL MEMBUAT LAGU*\n\n> AI gagal memproses permintaanmu. Coba lagi dengan prompt yang berbeda.`)
        }

        const song = data.data

        let caption = `♪ *AI SONG GENERATED* ♪\n\n`
        caption += `◈ *Judul:* ${song.title}\n`
        caption += ` *Style:* ${song.musicStyle || style}\n`
        caption += `♪ *Vokal:* ${song.vocalGender || gender}\n`
        caption += `◷ *Durasi:* ${Math.floor(song.duration)} detik\n\n`

        if (song.lyric && song.lyric !== 'null') {
            caption += ` *Lirik:*\n_${song.lyric.substring(0, 500)}${song.lyric.length > 500 ? '...' : ''}_\n\n`
        }

        caption += `_Powered by Ponta Labs AI_`

        if (song.imageUrl) {
            await sock.sendMessage(m.chat, {
                image: { url: song.imageUrl },
                caption: caption
            }, { quoted: m })
        } else {
            await m.reply(caption)
        }

        if (song.musicUrl) {
            await sock.sendMessage(m.chat, {
                audio: { url: song.musicUrl },
                mimetype: 'audio/mpeg',
                ptt: false 
            }, { quoted: m })
        } else {
            await m.reply(`▲ Lagu berhasil dibuat, tapi URL audionya tidak ditemukan.`)
        }

        await m.react('✓')

    } catch (error) {
        console.error('[songai] Error Final:', error)
        await m.react('✕')
        
        let errMsg = error.message
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            errMsg = 'Server AI benar-benar tidak merespon (Timeout setelah 3x percobaan). Silakan coba beberapa saat lagi.'
        } else if (error.response && error.response.status === 401) {
            errMsg = 'API Key tidak valid atau masa berlakunya sudah habis.'
        }

        return m.reply(`✕ *TERJADI KESALAHAN*\n\n> ${errMsg}`)
    }
}

module.exports = {
    config: pluginConfig,
    handler
}