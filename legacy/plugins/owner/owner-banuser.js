// owner/owner-banuser — satu file: metadata + kode fitur (gabungan dari engine6/plugins/owner/owner-banuser.js)
const __vx = require("../../lib/adapter/e6.js")
const __meta = {
  "name": "banuser",
  "command": [
    "banuser"
  ],
  "category": "owner",
  "desc": "Perintah banuser",
  "usage": "ban",
  "owner": true,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "premium": false
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/owner-banuser", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/owner-banuser.js'
  const module = { exports: {} }; const exports = module.exports;
  module.exports = async function (__dinomd_imp, __dinomd_meta) {
  
  
  let handler = async (m, { text }) => {
  	if (!text) throw 'Who wants to be banned?';
  	let who;
  	if (m.isGroup) who = m.mentionedJid[0];
  	else who = m.chat;
  	if (!who) throw 'Tag??';
  	global.db.data.users[who].banned = true;
  	m.reply('Success!');
  };
  handler.help = ['ban'];
  handler.tags = ['owner'];
  handler.command = /^ban(user)?$/i;
  handler.owner = true;
  
  const __dinomd_default = handler;;
  
  ;return { default: __dinomd_default };
  }
  
  return module.exports
})
