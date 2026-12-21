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


const axios = require("axios")
const { generateWAMessageFromContent, proto } = require('@whiskeysockets/baileys');

let handler = async (m, { dinomd, example, text }) => {
if (!text) return m.reply(example("linknya"))
if (!text.startsWith("http://") && !text.startsWith("https://")) return m.reply("Link tautan tidak valid")
await axios.get(`https://widipe.com/isgd?link=${text.toLowerCase()}`).then(async (e) => {
let result = e.data
const link = `
* *Shortlink by is.gd*
 ${result.hasil.shorturl}
`.toString()
return m.reply(link)
}).catch(e => m.reply("Error!" + e))
}

handler.command = ["shortlink2"]

module.exports = handler

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
