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

const pluginConfig = {
  name: 'smeme',
  alias: ['smeme-animated'],
  category: 'sticker',
  description: 'Buat stiker meme dari gambar dengan Memegen API',
  usage: '.smeme <teks_atas>|<teks_bawah> (reply gambar)',
  example: '.smeme atas|bawah (sambil balas gambar)',
  cooldown: 5,
  energi: 2,
};

function encodeText(value) {
  const text = String(value || '').trim();
  if (!text) return '_';
  return encodeURIComponent(text).replace(/%20/g, '_');
}

function buildMemegenUrl(imageUrl, top, bottom) {
  const upper = encodeText(top);
  const lower = encodeText(bottom);
  const background = encodeURIComponent(imageUrl);
  return `https://api.memegen.link/images/custom/${upper}/${lower}.png?background=${background}&font=impact`;
}

async function renderMeme(imageUrl, top, bottom) {
  const url = buildMemegenUrl(imageUrl, top, bottom);
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 15 * 1024 * 1024,
    headers: { 'User-Agent': 'DAFZZ-BOT/2.1' },
    validateStatus: status => status >= 200 && status < 300
  });

  const mime = String(response.headers?.['content-type'] || '').toLowerCase();
  const buffer = Buffer.from(response.data || []);
  if (!mime.startsWith('image/') || buffer.length < 100) {
    throw new Error('Memegen tidak mengembalikan gambar. Coba lagi atau gunakan gambar lain.');
  }
  return buffer;
}

async function handler(m, { sock }) {
  const text = String(m.text || '').trim();
  if (!text.includes('|')) {
    return m.reply(`▲ Format: teks_atas|teks_bawah\nContoh: ${m.prefix}${m.command} atas|bawah (reply gambar)`);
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

    // Memegen menerima background berupa URL publik. Gunakan uploader terpadu
    // yang sudah tersedia di repo (tanpa API key, Sharp, atau Canvas).
    const imageType = sniff(imageBuffer);
    if (!String(imageType.mime || '').startsWith('image/')) {
      throw new Error('File yang dikirim bukan gambar yang didukung.');
    }
    let memeBuffer = null;
    const failures = [];

    // Beberapa host upload menghalangi fetch dari server Memegen (HTTP 415).
    // Coba provider satu per satu sampai Memegen benar-benar berhasil membaca gambar.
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
        const status = error?.response?.status;
        failures.push(`${host}: ${status ? `HTTP ${status}` : error?.message || 'gagal'}`);
        console.warn(`[smeme] Provider ${host} tidak dapat dipakai Memegen:`, error?.message || error);
      }
    }

    if (!memeBuffer) {
      throw new Error(`Semua host gambar gagal dibaca Memegen (${failures.join('; ')}). Coba lagi nanti.`);
    }
    const stickerConfig = config.sticker || {};
    await sock.sendImageAsSticker(m.chat, memeBuffer, m, {
      packname: stickerConfig.packname || config.packname || 'DAFZZ BOT',
      author: stickerConfig.author || config.author || 'DAFZZ BOT'
    });

    await m.react('✓');
  } catch (error) {
    console.error('[smeme] Gagal membuat sticker via Memegen:', error?.stack || error);
    await m.react('✕').catch(() => {});
    return m.reply(`✕ Gagal membuat meme: ${error?.message || 'Kesalahan tidak diketahui'}`);
  }
}

module.exports = { config: pluginConfig, handler };
