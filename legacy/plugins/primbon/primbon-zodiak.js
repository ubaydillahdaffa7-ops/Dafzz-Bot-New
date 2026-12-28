/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

// Database zodiak lokal: tanpa API, API key, atau request internet.
const zodiacData = {
  aries: ['Aries', '21 Maret – 19 April', 'Api', 'Berani, berinisiatif, penuh energi, dan menyukai tantangan.', 'Tegas mengambil keputusan, optimis, dan bersemangat memulai hal baru.', 'Jaga kesabaran. Tidak semua hal harus diselesaikan dengan terburu-buru.'],
  taurus: ['Taurus', '20 April – 20 Mei', 'Tanah', 'Stabil, tekun, realistis, dan menghargai kenyamanan.', 'Konsisten, dapat diandalkan, dan teguh dalam bekerja.', 'Tetap terbuka pada perubahan dan jangan terlalu kaku pada kebiasaan.'],
  gemini: ['Gemini', '21 Mei – 20 Juni', 'Udara', 'Komunikatif, ingin tahu, adaptif, dan cepat menangkap informasi.', 'Mudah belajar, luwes berdiskusi, dan melihat banyak sudut pandang.', 'Pilih prioritas agar energi tidak terpecah ke terlalu banyak hal.'],
  cancer: ['Cancer', '21 Juni – 22 Juli', 'Air', 'Peka, perhatian, intuitif, dan menghargai kedekatan.', 'Peduli terhadap sekitar, setia, dan memahami suasana.', 'Sampaikan kebutuhan dengan jelas dan sisihkan waktu untuk diri sendiri.'],
  leo: ['Leo', '23 Juli – 22 Agustus', 'Api', 'Ekspresif, percaya diri, hangat, dan kreatif.', 'Berani tampil, mampu menyemangati orang lain, dan punya daya cipta.', 'Beri ruang bagi pendapat orang lain; kolaborasi membuat hasil lebih kuat.'],
  virgo: ['Virgo', '23 Agustus – 22 September', 'Tanah', 'Teliti, analitis, praktis, dan menyukai keteraturan.', 'Cermat melihat detail, terorganisasi, dan berorientasi solusi.', 'Tidak semua hal harus sempurna. Selesaikan yang penting terlebih dahulu.'],
  libra: ['Libra', '23 September – 22 Oktober', 'Udara', 'Diplomatis, kooperatif, menghargai keseimbangan, dan estetis.', 'Mampu menengahi perbedaan dan mempertimbangkan berbagai sisi.', 'Jangan menunda keputusan hanya demi menyenangkan semua orang.'],
  scorpio: ['Scorpio', '23 Oktober – 21 November', 'Air', 'Fokus, mendalam, tekun, dan menjaga privasi.', 'Gigih, observatif, dan mampu menekuni sesuatu dengan serius.', 'Bangun kepercayaan melalui komunikasi terbuka dan fleksibilitas.'],
  sagittarius: ['Sagittarius', '22 November – 21 Desember', 'Api', 'Optimis, suka mengeksplorasi, terbuka, dan mandiri.', 'Antusias belajar, berpikiran luas, dan berani mencoba pengalaman baru.', 'Periksa detail dan tuntaskan tanggung jawab sebelum beralih ke hal baru.'],
  capricorn: ['Capricorn', '22 Desember – 19 Januari', 'Tanah', 'Disiplin, realistis, bertanggung jawab, dan berorientasi tujuan.', 'Terencana, konsisten, dan mampu bertahan dalam proses panjang.', 'Seimbangkan target dengan istirahat dan apresiasi kemajuan kecil.'],
  aquarius: ['Aquarius', '20 Januari – 18 Februari', 'Udara', 'Mandiri, orisinal, berpikiran terbuka, dan visioner.', 'Kreatif mencari solusi dan tertarik pada gagasan baru.', 'Jelaskan ide dengan sederhana agar mudah diwujudkan bersama.'],
  pisces: ['Pisces', '19 Februari – 20 Maret', 'Air', 'Imajinatif, empatik, intuitif, dan peka terhadap lingkungan.', 'Kreatif, penuh pertimbangan, dan memahami perspektif orang lain.', 'Tetapkan batas yang sehat dan ubah ide menjadi langkah nyata.']
};

const dailyNotes = [
  'Fokus pada satu prioritas utama. Langkah kecil yang konsisten lebih berguna daripada rencana yang terus ditunda.',
  'Luangkan waktu mengevaluasi keputusan. Informasi yang jelas membantu menentukan langkah berikutnya.',
  'Komunikasi terbuka dapat mencegah kesalahpahaman. Sampaikan pendapat dengan tenang dan dengarkan tanggapan.',
  'Manfaatkan kesempatan belajar hal baru, tetapi tetap perhatikan waktu dan tanggung jawab.',
  'Kerjakan hal penting secara bertahap. Istirahat yang cukup juga bagian dari produktivitas.',
  'Periksa kembali rencana dan detail kecil sebelum mengambil keputusan. Tidak perlu terburu-buru.',
  'Jaga keseimbangan antara target pribadi dan hubungan dengan orang sekitar.'
];

function getDailyNote(sign) {
  const now = new Date();
  const dayIndex = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return dailyNotes[(dayIndex + Object.keys(zodiacData).indexOf(sign)) % dailyNotes.length];
}

let handler = async (m, { dinomd, text, command, isCreator, Reply }) => {
  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);

  if (checkLimit(m.sender, global.isPrem(m.sender), isCreator))
    return Reply(global.mess.limit);

  if (!text) return Reply(
    '╭┈┈⬡「 ◎ *ᴢᴏᴅɪᴀᴋ ᴍᴇɴᴜ* 」\n' +
    '┃ ✧ Contoh: *.' + command + ' pisces*\n' +
    '┃ ✧ Pilihan: Aries, Taurus, Gemini, Cancer, Leo, Virgo,\n' +
    '┃ ✧ Libra, Scorpio, Sagittarius, Capricorn, Aquarius, Pisces.\n' +
    '╰┈┈┈┈┈┈┈┈⬡'
  );

  const sign = text.trim().toLowerCase();
  const zodiac = zodiacData[sign];
  if (!zodiac)
    return Reply('✕ Nama zodiak tidak valid. Gunakan salah satu dari 12 zodiak yang tersedia.');

  addLimit(m.sender, global.isPrem(m.sender), isCreator);

  const today = new Date();
  const date = today.toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta'
  });
  const hasil =
    '╭┈┈⬡「 ◎ *ᴢᴏᴅɪᴀᴋ ' + zodiac[0].toUpperCase() + '* 」\n' +
    '┃\n' +
    '┃ ✧ ᴛᴀɴɢɢᴀʟ : ' + date + '\n' +
    '┃ ✧ ᴘᴇʀɪᴏᴅᴇ : ' + zodiac[1] + '\n' +
    '┃ ✧ ᴇʟᴇᴍᴇɴ   : ' + zodiac[2] + '\n' +
    '┃\n' +
    '┃ ◈ *ᴋᴀʀᴀᴋᴛᴇʀ*\n' +
    '┃ ' + zodiac[3] + '\n' +
    '┃\n' +
    '┃ ✦ *ᴋᴇʟᴇʙɪʜᴀɴ*\n' +
    '┃ ' + zodiac[4] + '\n' +
    '┃\n' +
    '┃ ❖ *ᴄᴀᴛᴀᴛᴀɴ ʜᴀʀɪ ɪɴɪ*\n' +
    '┃ ' + getDailyNote(sign) + '\n' +
    '┃\n' +
    '┃ ◇ *ᴘᴇɴɢɪɴɢᴀᴛ*\n' +
    '┃ ' + zodiac[5] + '\n' +
    '╰┈┈┈┈┈┈┈┈⬡\n\n' +
    '_Informasi zodiak umum untuk hiburan dan refleksi, bukan prediksi ilmiah._';

  try {
    // Pertahankan fake thumbnail/gambar menu bawaan dari implementasi lama.
    await dinomd.sendMessage(m.chat, {
      image: { url: global.image.menu },
      caption: hasil
    }, { quoted: m });
  } catch (e) {
    console.error('[ZODIAK_LOCAL]', e);
    return Reply(hasil);
  }
};

handler.command = ['zodiak'];
module.exports = handler;
export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
