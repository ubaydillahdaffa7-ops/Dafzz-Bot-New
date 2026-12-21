// fun/fun-cekalim — satu file: metadata + kode fitur (gabungan dari engine2/plugins/fun/fun-cekalim.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "cekalim"
  ],
  "category": "fun",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur cekalim (dari DAFZZ BOT-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/fun-cekalim", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/fun-cekalim.js'
  const __vxExports = {};
  const { renderCekCanvas, getAvatarBuffer } = require("../../lib/ext/lib/canvas-fun.js");
  
  let handler = async (m, { conn, sock }) => {
  	const client = conn || sock;
  	if (typeof global.react === 'function') await global.react(client, m, 'loading');
  
  	const who = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
  	const avatarBuffer = await getAvatarBuffer(client, who);
  
  	const score = Math.floor(Math.random() * 101);
  	let verdict = '';
  
  	if (score < 20) verdict = 'Jarang ibadah, hayo buruan taubat sebelum terlambat! :((';
  	else if (score < 40) verdict = 'Alim pas ada maunya atau pas kepepet doang~ x]';
  	else if (score < 60) verdict = 'Rajin ibadah, calon menantu idaman mertua! [wajah]';
  	else if (score < 80) verdict = 'Hafal juz amma dan selalu jaga pandangan, masyaAllah! [buku]✦';
  	else verdict = 'ALIM TINGKAT TINGGI, AURA KESALEHAN BERSINAR TERANG! ★[ibadah]';
  
  	const canvasBuffer = await renderCekCanvas({
  		title: '[tasbih] CEK TINGKAT ALIM [tasbih]',
  		name: `@${who.split('@')[0]}`,
  		score: `${score}%`,
  		ratingText: verdict,
  		avatarBuffer,
  		emoji: '[ibadah]'
  	});
  
  	await client.sendMessage(
  		m.chat,
  		{
  			image: canvasBuffer,
  			caption: `[tasbih] CEK TINGKAT ALIM [tasbih]\n\n[user] *Target:* @${who.split('@')[0]}\n[grafik] *Hasil:* *${score}%*\n\n[chat] *Penilaian:* _${verdict}_`,
  			mentions: [who]
  		},
  		{ quoted: m }
  	);
  
  	if (typeof global.react === 'function') await global.react(client, m, 'success');
  };
  
  handler.help = ['cekalim'];
  handler.tags = ['fun'];
  handler.command = /^(cekalim)$/i;
  handler.limit = true;
  handler.register = true;
  
  const __vxDefault = handler;
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
