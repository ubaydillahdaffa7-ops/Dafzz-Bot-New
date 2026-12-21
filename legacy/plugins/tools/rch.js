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

let handler = async (m, {
    dinomd,
    lena,
    Reply,
    command,
    text,
    prefix,
    isCreator,
    isPremium,
    isRegistered,
    checkLimit,
    addLimit
}) => {
    const sock = dinomd || lena;
    const mess = global.mess || {};
    const botname = global.botname || 'DAFZZ BOT';

    if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
        return Reply(mess.verifikasi || '✕ Kamu belum terdaftar.');
    }
    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return Reply(mess.limit || '✕ Limit kamu habis.');
    }

    if (!text) {
        return Reply(
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ᴠɪᴘ ⌟\`
> ◦ ғᴏʀᴍᴀᴛ : ${prefix}${command} <ʟɪɴᴋ_ᴄʜᴀɴɴᴇʟ> <ᴇᴍᴏᴊɪ>
> ◦ ᴄᴏɴᴛᴏʜ : ${prefix}${command} https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b ,✦
> ◦ ᴋᴇᴛᴇʀᴀɴɢᴀɴ :
> ◦ ᴜʀʟ : Link postingan saluran WhatsApp (wajib ada ID postingan)
> ◦ ᴇᴍᴏᴊɪ : Bisa dengan koma (,✦,♡), spasi ( ✦), atau tanpa koma
> ◦ ʙᴀᴛᴀꜱ : Minimal 1 emoji`);
    }

    const parts = text.trim().split(/\s+/);
    const channelUrl = parts[0];
    const reactionInput = parts.slice(1).join(' ');

    if (!channelUrl || !reactionInput) {
        return Reply(
`\`⌜ ꜰᴏʀᴍᴀᴛ ꜱᴀʟᴀʜ ⌟\`
> ◦ ᴛᴇʀᴅᴇᴛᴇᴋꜱɪ ɪɴᴘᴜᴛ ᴛɪᴅᴀᴋ ʟᴇɴɢᴋᴀᴘ
> ◦ ᴜʀʟ : ${channelUrl || '-'}
> ◦ ᴇᴍᴏᴊɪ : ${reactionInput || '-'}
> ◦ ᴄᴏɴᴛᴏʜ : ${prefix}${command} https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b ,✦`);
    }

    if (!/whatsapp\.com\/channel\/[a-zA-Z0-9_-]+\/[0-9]+/i.test(channelUrl)) {
        return Reply(
`\`⌜ ᴜʀʟ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ ⌟\`
> ◦ ᴘᴇsᴀɴ : Tautannya salah. Kirim URL postingan, bukan URL channel utama.
> ◦ ᴄᴏɴᴛᴏʜ : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b`);
    }

    const rawTokens = reactionInput.split(/[,\s]+/).filter(Boolean);
    let formattedReaction = rawTokens.join(',');
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
        const segList = [];
        for (const tok of rawTokens) {
            for (const s of seg.segment(tok)) {
                if (s.segment.trim()) segList.push(s.segment);
            }
        }
        if (segList.length) formattedReaction = segList.join(',');
    }
    if (!formattedReaction) {
        return Reply(`\`⌜ ᴇᴍᴏᴊɪ ᴋᴏsᴏɴɢ ⌟\`\n> ◦ Masukkan minimal satu emoji reaksi.`);
    }

    if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);
    await sock.sendMessage(m.chat, { react: { text: '◌', key: m.key } }).catch(() => {});

    const waitMsg = await Reply(
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ᴠɪᴘ ⌟\`
> ◦ ꜱᴛᴀᴛᴜꜱ : ᴍᴇɴɢɪʀɪᴍ ᴛᴀꜱᴋ ᴋᴇ ꜱᴇʀᴠᴇʀ ᴠɪᴘ...
> ◦ ᴜʀʟ : ${channelUrl.slice(0, 50)}${channelUrl.length > 50 ? '...' : ''}
> ◦ ᴇᴍᴏᴊɪ : ${formattedReaction}`);

    try {
        const yonzApiKey = process.env.YONZ_API_KEY || '';
        const targetApiUrl = 'https://rch.yonz.cloud/api/vip/open-api/react';

        let responseData = null;
        let lastErr = null;

        try {
            const res = await axios.get(targetApiUrl, {
                params: {
                    api_key: yonzApiKey,
                    url: channelUrl,
                    reaction: formattedReaction
                },
                timeout: 35000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });
            if (res.data && res.data.success === true) {
                responseData = res.data;
            } else if (res.data && res.data.error) {
                throw new Error(res.data.error.message || 'API Error');
            }
        } catch (getErr) {
            lastErr = getErr;
        }

        if (!responseData) {
            try {
                const res = await axios.post(`${targetApiUrl}?api_key=${encodeURIComponent(yonzApiKey)}`, {
                    api_key: yonzApiKey,
                    url: channelUrl,
                    reaction: formattedReaction
                }, {
                    timeout: 35000,
                    headers: {
                        'Content-Type': 'application/json',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                    }
                });
                if (res.data && res.data.success === true) {
                    responseData = res.data;
                } else if (res.data && res.data.error) {
                    throw new Error(res.data.error.message || 'API Error');
                }
            } catch (postErr) {
                lastErr = postErr;
            }
        }

        if (!responseData) {
            const errDetail = lastErr?.response?.data?.error?.message || lastErr?.response?.data?.message || lastErr?.message || 'Gagal menghubungi server React Channel.';
            throw new Error(errDetail);
        }

        const taskObj = responseData.task || {};
        const vipObj = responseData.vip || {};
        const keyId = taskObj.key_id || '-';
        const taskStatus = taskObj.status || 'masuk antrean';
        const remaining = vipObj.pointRemaining !== undefined ? vipObj.pointRemaining : '-';
        const totalPoint = vipObj.pointTotal !== undefined ? vipObj.pointTotal : '-';
        const tierName = vipObj.tierName || vipObj.packageName || 'VIP';
        const emojiRes = taskObj.reaction_code || formattedReaction;

        const resultText =
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ᴠɪᴘ ⌟\`
> ◦ ꜱᴛᴀᴛᴜꜱ : ✓ *${responseData.message || 'Reaction VIP API masuk antrean.'}*
> ◦ ᴛᴀꜱᴋ ɪᴅ : \`${keyId}\`
> ◦ ꜱᴛᴀᴛᴜꜱ ᴛᴀꜱᴋ : *${taskStatus}*
> ◦ ᴜʀʟ : ${channelUrl}
> ◦ ᴇᴍᴏᴊɪ : ${emojiRes}
> ◦ ᴘᴀᴋᴇᴛ : ${tierName}
> ◦ ꜱɪꜱᴀ ᴘᴏɪɴ : ${remaining} / ${totalPoint}

> ◦ © ${botname}`;

        try {
            await sock.sendMessage(m.chat, { text: resultText, edit: waitMsg?.key });
        } catch {
            await Reply(resultText);
        }

        await sock.sendMessage(m.chat, { react: { text: '✓', key: m.key } }).catch(() => {});

    } catch (error) {
        console.error('[RCH ERROR]', error?.response?.data || error.message);
        await sock.sendMessage(m.chat, { react: { text: '✕', key: m.key } }).catch(() => {});

        const errorData = error.response?.data?.error;
        const errorMsg = errorData?.message || error.response?.data?.message || error.message || 'Gagal mengirim reaction';
        const errType = errorData?.type ? ` [${errorData.type}]` : '';

        const errText =
`\`⌜ ʀᴇᴀᴄᴛ ᴄʜᴀɴɴᴇʟ ɢᴀɢᴀʟ ⌟\`
> ◦ ᴘᴇꜱᴀɴ${errType} : ${errorMsg}
> ◦ ᴛɪᴘꜱ : Pastikan URL tautan postingan channel valid (berisi ID post di ujung link)
> ◦ ᴄᴏɴᴛᴏʜ : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b`;

        try {
            await sock.sendMessage(m.chat, { text: errText, edit: waitMsg?.key });
        } catch {
            await Reply(errText);
        }
    }
};

handler.command = ['rch'];
handler.category = 'tools';
handler.description = 'React channel WhatsApp VIP (multi emoji)';
handler.limit = true;

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
