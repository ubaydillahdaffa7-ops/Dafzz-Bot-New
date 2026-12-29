// DAFZZ BOT — cek operator berdasarkan NDC/prefix resmi, offline dan tanpa API key.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["cektri", "cektri2", "triinfo"],
  category: "tools",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Identifikasi operator dari prefix nomor seluler Indonesia.",
  usage: ".cektri <nomor>"
}
module.exports = __vx.plugin("vxnew/tools/cektri", __meta, async function () {
  // NDC seluler mengidentifikasi alokasi prefix, bukan status kartu atau operator setelah porting.
  const prefixes = [
    { codes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"], name: "Telkomsel" },
    { codes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858", "0895", "0896", "0897", "0898", "0899"], name: "Indosat Ooredoo Hutchison (IM3 / Tri)" },
    { codes: ["0817", "0818", "0819", "0831", "0838", "0859", "0877", "0878"], name: "XLSMART (XL / AXIS)" },
    { codes: ["0881", "0882", "0887", "0888", "0889"], name: "XLSMART (Smartfren)" }
  ]
  const handler = async (m, { text, usedPrefix, command }) => {
    const raw = String(text || "").trim()
    if (!raw) return m.reply("⌜ CEK OPERATOR ⌟\n\nContoh: " + usedPrefix + command + " 089512345678")
    let number = raw.replace(/[\s().+-]/g, "")
    if (number.startsWith("0062")) number = "62" + number.slice(4)
    if (number.startsWith("62")) number = "0" + number.slice(2)
    if (!/^08\d{8,12}$/.test(number)) return m.reply("Format nomor Indonesia tidak valid. Gunakan format 08xxxxxxxxxx atau 628xxxxxxxxxx.")
    let found = null
    for (const group of prefixes) {
      const code = group.codes.sort((a, b) => b.length - a.length).find(prefix => number.startsWith(prefix))
      if (code && (!found || code.length > found.code.length)) found = { code, name: group.name }
    }
    if (!found) return m.reply("Prefix " + number.slice(0, 5) + " belum ada dalam daftar NDC yang dikenali.")
    const tri = ["0895", "0896", "0897", "0898", "0899"].some(code => number.startsWith(code))
    const result = "⌜ CEK OPERATOR • OFFLINE ⌟\n\n" +
      "Nomor: " + number.slice(0, 4) + "••••" + number.slice(-3) + "\n" +
      "Prefix terdeteksi: " + found.code + "\n" +
      "Alokasi operator: " + found.name + "\n" +
      "Tri: " + (tri ? "Ya, prefix Tri" : "Bukan prefix Tri yang terdaftar") + "\n\n" +
      "_Hasil berdasarkan alokasi prefix NDC Komdigi. Tidak memeriksa status aktif, masa aktif, kuota, atau operator aktual setelah porting nomor._"
    return m.reply(result)
  }
  handler.help = ["cektri <nomor>"]
  handler.tags = ["tools"]
  handler.command = /^(cektri|cektri2|triinfo)$/i
  handler.limit = 1
  return handler
})
