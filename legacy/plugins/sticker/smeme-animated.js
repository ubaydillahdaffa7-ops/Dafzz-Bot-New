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

const MEME_API = 'https://memegenscript.com/images/custom';

const pluginConfig = {
  name: 'smeme',
  alias: ['smeme-animated'],
  category: 'sticker',
  description: 'Buat stiker meme dari gambar sendiri dengan Memegenscript API',
  usage: '.smeme <teks_atas>|<teks_bawah> (reply gambar)',
  example: '.smeme atas|bawah (sambil balas gambar)',
  cooldown: 5,
  energi: 2,
};

async function renderMeme(imageUrl, top, bottom) {
  // Memegenscript menerima background gambar publik dan mengembalikan URL hasil render.
  // Tidak memerlukan API key, template ID, Design ID, Sharp, atau Canvas.
  const created = await axios.post(MEME_API, {
    background: imageUrl,
    text: [top || '', bottom || ''],
    font: 'impact',
    extension: 'png'
  }, {
    timeout: 60000,
    maxContentLength: 1024 * 1024,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'DAFZZ-BOT/2.1'
    },
    validateStatus: status => status >= 200 && status < 300
  });

  const memeUrl = created.data?.url;
  if (typeof memeUrl !== 'string' || !/^https:\/\//i.test(memeUrl)) {
    throw new Error('API meme tidak mengembalikan URL gambar yang valid.');
  }

  const response = await axios.get(memeUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 15 * 1024 * 1024,
    headers: { 'User-Agent': 'DAFZZ-BOT/2.1' },
    validateStatus: status => status === 200
  });

  const mime = String(response.headers?.['content-type'] || '').toLowerCase();
  const buffer = Buffer.from(response.data || []);
  if (!mime.startsWith('image/') || buffer.length < 100) {
    throw new Error('Memegenscript tidak mengembalikan file gambar yang valid.');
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

    const imageType = sniff(imageBuffer);
    if (!String(imageType.mime || '').startsWith('image/')) {
      throw new Error('File yang dikirim bukan gambar yang didukung.');
    }

    let memeBuffer = null;
    const failures = [];

    // Memegenscript membutuhkan URL publik. Coba provider satu per satu karena
    // beberapa host dapat diunggah tetapi tidak dapat diambil dari server API.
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
        const apiMessage = error?.response?.data?.error || error?.response?.data?.message;
        failures.push(`${host}: ${status ? `HTTP ${status}${apiMessage ? ` — ${String(apiMessage).slice(0, 100)}` : ''}` : error?.message || 'gagal'}`);
        console.warn(`[smeme] Provider ${host} gagal diproses Memegenscript:`, error?.message || error);
      }
    }

    if (!memeBuffer) {
      throw new Error(`Semua host gambar gagal diproses Memegenscript (${failures.join('; ')}).`);
    }

    const stickerConfig = config.sticker || {};
    await sock.sendImageAsSticker(m.chat, memeBuffer, m, {
      packname: stickerConfig.packname || config.packname || 'DAFZZ BOT',
      author: stickerConfig.author || config.author || 'DAFZZ BOT'
    });

    await m.react('✓');
  } catch (error) {
    console.error('[smeme] Gagal membuat sticker via Memegenscript:', error?.stack || error);
    await m.react('✕').catch(() => {});
    return m.reply(`✕ Gagal membuat meme: ${error?.message || 'Kesalahan tidak diketahui'}`);
  }
}

module.exports = { config: pluginConfig, handler };
