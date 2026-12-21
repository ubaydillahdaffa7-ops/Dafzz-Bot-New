// DAFZZ BOT
'use strict'
// Cek apakah nomor terdaftar di WhatsApp (+ bio & foto profil bila ada). .cekwa 628123456789
const withTimeout = (p, ms = 15000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])

module.exports = {
  platform: 'whatsapp',
  name: 'cekwa',
  alias: ['ceknomorwa', 'wacheck'],
  category: 'tools',
  desc: 'Cek nomor terdaftar WhatsApp atau tidak (.cekwa 628123456789)',
  async run({ sock, m, args, text, reply, prefix }) {
    const nums = [...new Set(String(text || '').split(/[\s,\n]+/).map((x) => x.replace(/\D/g, '')).filter((x) => x.length >= 8))].slice(0, 10)
    if (!nums.length) return reply(`Masukkan nomor (maks 10, pisah spasi).\nContoh: ${prefix}cekwa 628123456789`)
    const lines = []
    for (let n of nums) {
      if (n.startsWith('0')) n = '62' + n.slice(1)
      try {
        const [r] = (await withTimeout(sock.onWhatsApp(n))) || []
        if (!r?.exists) { lines.push(`❌ ${n} — tidak terdaftar`); continue }
        let bio = ''
        try { const st = await withTimeout(sock.fetchStatus(r.jid), 8000); const s = Array.isArray(st) ? st[0]?.status : st; bio = s?.status || '' } catch {}
        lines.push(`✅ ${n} — terdaftar${bio ? `\n   Bio: ${String(bio).slice(0, 120)}` : ''}`)
      } catch (e) { lines.push(`⚠️ ${n} — gagal dicek (${e.message})`) }
    }
    return reply(`📲 *CEK NOMOR WHATSAPP*\n\n${lines.join('\n')}`)
  }
}
