/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;



const axios = require('axios');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let handler = async (m, { dinomd, text, command, isCreator, isPremium, Reply, example }) => {
    if (!isCreator && !isPremium) return Reply(global.mess.prem);
    if (!text) return Reply(example("Rip Indo, musik rap tentang korupsi dan tikus kantor"));

    let title = "AI Song";
    let prompt = text;
    if (text.includes(',')) {
        const parts = text.split(',');
        title = parts[0].trim();
        prompt = parts.slice(1).join(',').trim();
    }
    if (!prompt) prompt = title;

    try {
        Reply(global.mess.wait);
        await dinomd.sendMessage(m.chat, { react: { text: "♪", key: m.key } });

        const startResponse = await axios.get(`${global.api.dinomd.url}/ai/sunora`, {
            params: {
                apikey: global.api.dinomd.key,
                prompt: prompt,
                title: title
            },
            timeout: 60000
        });

        const startData = startResponse.data;
        if (!startData.status || !startData.jobId) {
            throw new Error(startData.message || "Gagal memulai pembuatan musik");
        }

        const jobId = startData.jobId;
        let attempts = 0;
        let maxAttempts = 60;
        let result = null;

        while (attempts < maxAttempts) {
            await sleep(5000);
            try {
                const pollResponse = await axios.get(`${global.api.dinomd.url}/ai/sunora/status`, {
                    params: {
                        apikey: global.api.dinomd.key,
                        jobId: jobId
                    },
                    timeout: 30000
                });
                const pollData = pollResponse.data;
                if (pollData && pollData.status) {
                    if (pollData.jobStatus === "completed") {
                        result = pollData.result;
                        break;
                    } else if (pollData.jobStatus === "failed") {
                        throw new Error("Pembuatan musik gagal di server.");
                    }
                }
            } catch (e) {
                console.error("[BUATLAGU POLL ERROR]", e.message);
            }
            attempts++;
        }

        if (!result) {
            throw new Error("Timeout: Musik tidak selesai dibuat setelah 5 menit.");
        }

        const music1 = result.music_1;
        const music2 = result.music_2;

        if (music1 && music1.music_url) {
            const caption1 = `♪ *${music1.title || "AI Generated Song"} - Part 1*\n◈ Model: ${music1.model_version || 'foxaihub'}`;
            if (music1.image_url) {
                await dinomd.sendMessage(m.chat, {
                    image: { url: music1.image_url },
                    caption: caption1
                }, { quoted: m });
            } else {
                await Reply(caption1);
            }
            await dinomd.sendMessage(m.chat, {
                audio: { url: music1.music_url },
                mimetype: 'audio/mpeg',
                ptt: false
            }, { quoted: m });
        }

        if (music2 && music2.music_url) {
            const caption2 = `♪ *${music2.title || "AI Generated Song"} - Part 2*\n◈ Model: ${music2.model_version || 'foxaihub'}`;
            if (music2.image_url) {
                await dinomd.sendMessage(m.chat, {
                    image: { url: music2.image_url },
                    caption: caption2
                }, { quoted: m });
            } else {
                await Reply(caption2);
            }
            await dinomd.sendMessage(m.chat, {
                audio: { url: music2.music_url },
                mimetype: 'audio/mpeg',
                ptt: false
            }, { quoted: m });
        }

        await dinomd.sendMessage(m.chat, { react: { text: "✓", key: m.key } });

    } catch (e) {
        console.error('[BUATLAGU ERROR]', e);
        await dinomd.sendMessage(m.chat, { react: { text: "✕", key: m.key } });
        let errorMsg = e.message || 'Gagal membuat lagu';
        if (e.response?.data?.message) errorMsg = e.response.data.message;
        Reply(`✕ ${errorMsg}`);
    }
}

handler.command = ['buatlagu']
handler.help = ['buatlagu judullagu,prompt']
handler.tags = ['ai', 'tools']
handler.premium = true

module.exports = handler;


export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
