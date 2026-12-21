// DAFZZ BOT
'use strict'
const crypto = require('crypto')

module.exports = {
  name: 'hash',
  alias: ['sha256'],
  category: 'tools',
  desc: 'SHA-256 dari teks',

  async run({ text, reply, prefix }) {
    if (!text) return reply(`Contoh: ${prefix}hash halo`)
    await reply(crypto.createHash('sha256').update(text).digest('hex'))
  }
}
