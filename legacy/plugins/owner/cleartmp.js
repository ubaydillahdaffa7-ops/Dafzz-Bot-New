// DAFZZ BOT
'use strict'
// .cleartmp — hapus file sampah di database/tmp
const fs = require('fs')
const path = require('path')

module.exports = {
  name: 'cleartmp',
  category: 'owner',
  owner: true,
  desc: 'Bersihkan folder database/tmp',

  async run({ reply }) {
    const dir = path.join(__dirname, '..', '..', 'database', 'tmp')
    let deleted = 0
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        try { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); deleted++ } catch {}
      }
    }
    await reply(`✓ Berhasil membersihkan ${deleted} file sampah di folder tmp.`)
  }
}
