// fun/pacarcheck — satu file: metadata + kode fitur (gabungan dari engine5/plugins/fun/pacarcheck.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "pacarcheck",
  "command": [
    "pacarcheck",
    "pacaranrate"
  ],
  "category": "fun",
  "desc": "Fitur pacarcheck",
  "usage": ".pacarcheck",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/pacarcheck", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/pacarcheck.js'
  const __vxExports = {};
  const { generateFunCard } = require("../../lib/ext/lib/canvas/fun.js");
  
  const getCleanTag = (jid) => {
  	if (!jid) return '';
  	return String(jid).split('@')[0].split(':')[0];
  };
  
  const DATING_REASONS = [
  	'Karena senyumannya bikin meleleh seharian! <3)',
  	'Karena kalau ngobrol nyambung banget dari A-Z! [bicara]',
  	'Karena tatapan matanya bikin salah tingkah! :$',
  	'Karena sering jajanin kopi estetik tiap weekend! [kopi]',
  	'Karena kalau berantem langsung dikirim makanan enak! [pizza]',
  	'Karena humornya sefrekuensi bikin ketawa melulu! xD'
  ];
  
  const handler = async (m, { sock, text, usedPrefix }) => {
  	let targetJid = null;
  	let name = text?.trim();
  
  	if (m.mentionedJid && m.mentionedJid.length > 0) {
  		targetJid = m.mentionedJid[0];
  	} else if (m.quoted && m.quoted.sender) {
  		targetJid = m.quoted.sender;
  	} else if (!name) {
  		return sock.sendMessage(m.chat, { 
  			text: `[orang] *CEK POTENSI PACARAN*\n\nTag gebetan atau ketik namanya!\nContoh: *${usedPrefix}pacarcheck @user*\n\n(c) ${global.namaBot}` 
  		}, { quoted: m });
  	}
  
  	let captionTag = name;
  	let cardName = name;
  
  	if (targetJid) {
  		const cleanTag = getCleanTag(targetJid);
  		captionTag = `@${cleanTag}`;
  		if (!cardName) {
  			cardName = (m.quoted?.sender === targetJid && m.quoted?.pushName) ? m.quoted.pushName : `@${cleanTag}`;
  		}
  	}
  
  	const rate = Math.floor(Math.random() * 51) + 50;
  	const reason = DATING_REASONS[Math.floor(Math.random() * DATING_REASONS.length)];
  
  	let ppUrl = null;
  	if (targetJid && sock?.profilePictureUrl) {
  		try { 
  			ppUrl = await sock.profilePictureUrl(targetJid, 'image').catch(() => null); 
  		} catch (_) {}
  	}
  
  	const cardBuffer = await generateFunCard({
  		title: '[orang] CEK POTENSI PACARAN',
  		badgeText: `<3 ${rate}% MATCH`,
  		titleBg: '#ec4899',
  		badgeBg: '#ffea00',
  		name: cardName,
  		rate,
  		categoryLabel: 'Status Gebetan',
  		categoryValue: rate > 75 ? 'Calon Pacar Idaman <3' : 'Bisa Diusahakan [debar]',
  		descLabel: 'Alasan Cocok Pacaran',
  		descValue: reason,
  		footerText: 'Gunakan .tembak @user untuk jadian berpacaran!',
  		barColor: '#ec4899',
  		ppUrl
  	}).catch(() => null);
  
  	const replyText = `[orang] *HASIL CEK POTENSI PACARAN* [orang]\n\n` +
  		`[user] *Target:* ${captionTag}\n` +
  		`<3 *Potensi Pacaran:* *${rate}%*\n` +
  		`[ide] *Alasan:* _"${reason}"_\n\n` +
  		`[objek] _Gunakan .tembak ${captionTag} untuk melamar jadian sekarang!_ <3\n\n` +
  		`(c) ${global.namaBot}`;
  
  	await sock.sendMessage(m.chat, { react: { text: '<3', key: m.key } }).catch(() => null);
  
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
  
  handler.help = ['pacarcheck'];
  handler.tags = ['fun'];
  handler.command = ['pacarcheck', 'cekpacar', 'pacaranrate'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
