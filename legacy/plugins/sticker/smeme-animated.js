/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-_( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const axios = require('axios');
const config = require('../../settings');
const { upload, sniff, ORDER } = require('../../lib/uploader');
const { downloadMediaMessage, getContentType } = require('@whiskeysockets/baileys');

const MEME_API = 'https://memegen.rs/images/custom';

const pluginConfig = {
  name: 'smeme',
  alias: ['smeme-animated'],
  category: 'sticker',
  description: 'Buat stiker meme dari foto sendiri dengan Memegen.rs',
  usage: '.smeme <teks_atas>|<teks_bawah> (reply gambar)',
  example: '.smeme atas|bawah (sambil balas gambar)',
  cooldown: 5,
  energi: 2,
};

// Memegen memakai underscore sebagai spasi dan double underscore untuk "_" literal.
function encodeCaption(value) {
  const text = String(value || '').replace(/_/g, '__').replace(/\s/g, '_');
  return encodeURIComponent(text || '_');
}

async function renderMeme(imageUrl, top, bottom) {
  const url = `${MEME_API}/${encodeCaption(top)}/${encodeCaption(bottom)}.png?background=${encodeURIComponent(imageUrl)}`;
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 15 * 1024 * 1024,
    headers: {
      Accept: 'image/*',
      'User-Agent': 'DAFZZ-BOT/2.1'
    },
    validateStatus: status => status === 200
  });

  const buffer = Buffer.from(response.data || []);
  const imageType = sniff(buffer);
  if (!String(imageType.mime || '').startsWith('image/') || buffer.length < 100) {
    throw new Error('Memegen.rs tidak mengembalikan gambar yang valid.');
  }
  return buffer;
}

function errorSummary(error) {
  const status = error?.response?.status;
  if (status) {
    let detail = '';
    const data = error.response.data;
    if (Buffer.isBuffer(data)) detail = data.toString('utf8').slice(0, 180);
    else if (typeof data === 'string') detail = data.slice(0, 180);
    else if (data?.error) detail = String(data.error).slice(0, 180);
    return `HTTP ${status}${detail ? `: ${detail}` : ''}`;
  }
  return error?.message || 'gagal';
}

async function handler(m, { sock }) {
  const text = String(m.text || '').trim();
  if (!text.includes('|')) {
    return m.reply(`▲ Format: teks_atas|teks_bawah\\nContoh: ${m.prefix}${m.command} atas|bawah (reply gambar)`);
  }

  const [top, bottom] = text.split('|', 2).map(value => value.trim());
  if (!top && !bottom) return m.reply('▲ Isi minimal salah satu teks meme.');
  if (Buffer.byteLength(top, 'utf8') > 180 || Buffer.byteLength(bottom, 'utf8') > 180) {
    return m.reply('▲ Teks terlalu panjang. Maksimal 180 byte untuk setiap bagian.');
  }

  const quotedRaw = m.quoted?.raw || m.quoted;
  const currentRaw = m.raw || m.message;
  const isQuotedImage = !!m.quoted && (
    getContentType(quotedRaw?.message) === 'imageMessage' ||
    m.quoted.mtype === 'imageMessage'
  );
  const isImage = getContentType(currentRaw?.message) === 'imageMessage' ||
    getContentType(currentRaw) === 'imageMessage' ||
    m.mtype === 'imageMessage';

  if (!isImage && !isQuotedImage) {
    return m.reply(`▲ Reply gambar dengan caption ${m.prefix}${m.command} atas|bawah`);
  }

  try {
    const targetMsg = isQuotedImage ? quotedRaw : currentRaw;
    const imageBuffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: console });
    if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length < 16) {
      throw new Error('Gambar tidak berhasil diunduh atau kosong.');
    }
    if (imageBuffer.length > 10 * 1024 * 1024) {
      throw new Error('Ukuran gambar maksimal 10 MB untuk Memegen.rs.');
    }

    const imageType = sniff(imageBuffer);
    if (!String(imageType.mime || '').startsWith('image/')) {
      throw new Error('File yang dikirim bukan gambar yang didukung.');
    }

    let memeBuffer = null;
    const failures = [];

    // Memegen.rs mengambil background dari URL publik; gunakan uploader bot yang sudah ada.
    for (const host of ORDER) {
      try {
        const imageUrl = await upload(imageBuffer, {
          filename: `smeme-input.${imageType.ext || 'jpg'}`,
          mime: imageType.mime,
          hosts: [host]
        });
        memeBuffer = await renderMeme(imageUrl, top, bottom);
        break;
      } catch (error) {
        failures.push(`${host}: ${errorSummary(error)}`);
        console.warn(`[smeme] Provider ${host} gagal diproses Memegen.rs:`, error?.message || error);
      }
    }

    if (!memeBuffer) {
      throw new Error(`Semua host gambar gagal diproses Memegen.rs (${failures.join('; ')}).`);
    }

    const stickerConfig = config.sticker || {};
    await sock.sendImageAsSticker(m.chat, memeBuffer, m, {
      packname: stickerConfig.packname || config.packname || 'DAFZZ BOT',
      author: stickerConfig.author || config.author || 'DAFZZ BOT'
    });

    await m.react('✓');
  } catch (error) {
    console.error('[smeme] Gagal membuat sticker via Memegen.rs:', error?.stack || error);
    await m.react('✕').catch(() => {});
    return m.reply(`✕ Gagal membuat meme: ${error?.message || 'Kesalahan tidak diketahui'}`);
  }
}

module.exports = { config: pluginConfig, handler };
