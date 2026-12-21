// fun/cekstalker — satu file: metadata + kode fitur (gabungan dari engine5/plugins/fun/cekstalker.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "cekstalker",
  "command": [
    "cekstalker",
    "stalkerrate"
  ],
  "category": "fun",
  "desc": "Fitur cekstalker",
  "usage": ".cekstalker",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/cekstalker", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekstalker.js'
  const __vxExports = {};
  const { generateFunCard } = require("../../lib/ext/lib/canvas/fun.js");
  
  const getCleanTag = (jid) => {
  	if (!jid) return '';
  	return String(jid).split('@')[0].split(':')[0];
  };
  
  const GAYA_STALKER = [
  	{ tipe: 'Stalker Profesional 8)', desc: 'Sering kepoin story sampai ke postingan 3 tahun lalu!' },
  	{ tipe: 'Pengagum Rahasia [diam]', desc: 'Cuma berani ngeliatin foto profil tanpa berani nge-chat.' },
  	{ tipe: 'Detektif Media Sosial [detektif]', desc: 'Tahu semua seluk beluk teman & aktivitas harianmu.' },
  	{ tipe: 'Stalker Gagal x]', desc: 'Niatnya kepoin story tapi kepencet love postingan lama!' }
  ];
  
  const handler = async (m, { sock, text }) => {
  	let targetJid = null;
  	let name = text?.trim();
  
  	if (m.mentionedJid && m.mentionedJid.length > 0) {
  		targetJid = m.mentionedJid[0];
  	} else if (m.quoted && m.quoted.sender) {
  		targetJid = m.quoted.sender;
  	} else if (!name) {
  		targetJid = m.sender;
  	}
  
  	let captionTag = name;
  	let cardName = name;
  
  	if (targetJid) {
  		const cleanTag = getCleanTag(targetJid);
  		captionTag = `@${cleanTag}`;
  		if (!cardName) {
  			cardName = (targetJid === m.sender && m.pushName) ? m.pushName : (m.quoted?.sender === targetJid && m.quoted?.pushName ? m.quoted.pushName : `@${cleanTag}`);
  		}
  	}
  
  	const rate = Math.floor(Math.random() * 60) + 40;
  	const stalker = GAYA_STALKER[Math.floor(Math.random() * GAYA_STALKER.length)];
  
  	let ppUrl = null;
  	if (targetJid && sock?.profilePictureUrl) {
  		try { 
  			ppUrl = await sock.profilePictureUrl(targetJid, 'image').catch(() => null); 
  		} catch (_) {}
  	}
  
  	const cardBuffer = await generateFunCard({
  		title: '[detektif] CEK TINGKAT STALKER',
  		badgeText: `[cari] ${rate}% STALKER`,
  		titleBg: '#0f766e',
  		badgeBg: '#ffea00',
  		name: cardName,
  		rate,
  		categoryLabel: 'Tipe Stalker',
  		categoryValue: stalker.tipe,
  		descLabel: 'Perilaku Terdeteksi',
  		descValue: stalker.desc,
  		footerText: 'Hati-hati dalam menjelajahi linimasa sosial media!',
  		barColor: '#14b8a6',
  		ppUrl
  	}).catch(() => null);
  
  	const replyText = `[detektif] *CEK TINGKAT STALKER* [detektif]\n\n` +
  		`[user] *Subjek:* ${captionTag}\n` +
  		`[cari] *Level Stalker:* *${rate}%*\n` +
  		`[aktivitas] *Tipe Stalker:* ${stalker.tipe}\n\n` +
  		`[txt] *Keterangan:* _"${stalker.desc}"_\n\n` +
  		`© ${global.namaBot}`;
  
  	await sock.sendMessage(m.chat, { react: { text: '[detektif]', key: m.key } }).catch(() => null);
  
  	const mentions = targetJid ? [targetJid] : [];
  	if (cardBuffer) {
  		return sock.sendMessage(m.chat, {
  			image: cardBuffer,
  			caption: replyText,
  			mentions
  		}, { quoted: m });
  	} else {
  		return sock.sendMessage(m.chat, {
  			text: replyText,
  			mentions
  		}, { quoted: m });
  	}
  };
  
  handler.help = ['cekstalker'];
  handler.tags = ['fun'];
  handler.command = ['cekstalker', 'stalkerrate'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
