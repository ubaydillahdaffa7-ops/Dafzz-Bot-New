// DAFZZ BOT
'use strict'
// .text2biner <teks>   .biner2text <01001000 01100001 ...>
module.exports = {
  name: 'text2biner',
  alias: ['biner2text'],
  category: 'tools',
  desc: 'Konversi teks <-> biner (.text2biner, .biner2text)',

  async run({ command, text, prefix, reply }) {
    if (command === 'text2biner') {
      if (!text) return reply(`🚩 *TEXT TO BINARY*\n\nContoh: ${prefix}text2biner Halo`)
      const out = [...text].map((ch) => ch.charCodeAt(0).toString(2).padStart(8, '0')).join(' ')
      return reply(`*Hasil:*\n\n\`\`\`${out}\`\`\``)
    }
    if (!text) return reply(`🚩 *BINARY TO TEXT*\n\nContoh: ${prefix}biner2text 01001000 01100001 01101100 01101111`)
    const bin = text.replace(/\s+/g, '')
    if (!/^[01]+$/.test(bin)) return reply('❌ Hanya boleh berisi angka 0 dan 1.')
    if (bin.length % 8 !== 0) return reply('❌ Format biner tidak valid (harus kelipatan 8 bit).')
    const out = bin.match(/.{8}/g).map((b) => String.fromCharCode(parseInt(b, 2))).join('')
    return reply(`*Hasil:*\n\n\`\`\`${out}\`\`\``)
  }
}
