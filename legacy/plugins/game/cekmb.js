// Free Fire membership calculator — kalkulasi lokal, tanpa VXAPI.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["cekmb", "ffmb", "membershipff", "cekmembership"],
  category: "game",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Kalkulator estimasi diamond membership Free Fire secara lokal.",
  usage: ".cekmb [hari_mingguan] [hari_bulanan]"
}
const __vdir = __dirname.split('\\').join('/')
module.exports = __vx.plugin("vxnew/freefire/cekmb", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/cekmb.js"

  const handler = async (m, { args, usedPrefix, command }) => {
    const parseDays = (value, fallback) => {
      if (value === undefined || value === null || value === "") return fallback
      if (!/^\\d+$/.test(String(value))) throw new Error("Jumlah hari harus berupa angka bulat.")
      const n = Number(value)
      if (!Number.isSafeInteger(n) || n < 1 || n > 365) throw new Error("Jumlah hari harus antara 1 sampai 365.")
      return n
    }

    try {
      const weeklyDays = parseDays(args?.[0], 7)
      const monthlyDays = parseDays(args?.[1], 30)
      const weeklyDiamonds = weeklyDays * 50
      const monthlyDiamonds = monthlyDays * 50
      const totalDays = weeklyDays + monthlyDays
      const baseDiamonds = weeklyDiamonds + monthlyDiamonds
      const vipBonus = totalDays * 15
      const totalWithVip = baseDiamonds + vipBonus
      const fmt = n => n.toLocaleString("id-ID")

      const card =
        "╭━━━〔 FF MEMBERSHIP CALCULATOR 〕━━━\n" +
        "┃ Mingguan: " + weeklyDays + " hari (" + fmt(weeklyDiamonds) + " DM)\n" +
        "┃ Bulanan: " + monthlyDays + " hari (" + fmt(monthlyDiamonds) + " DM)\n" +
        "┃\n" +
        "┃ Total diamond dasar: " + fmt(baseDiamonds) + " DM\n" +
        "┃ Bonus Super VIP: +" + fmt(vipBonus) + " DM\n" +
        "┃ Total + VIP: " + fmt(totalWithVip) + " DM\n" +
        "┃\n" +
        "┃ Asumsi: klaim 50 DM/hari + bonus VIP 15 DM/hari.\n" +
        "┃ Hasil berupa estimasi berdasarkan asumsi tersebut,\n" +
        "┃ bukan pemeriksaan akun atau transaksi Free Fire.\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
      await m.reply(card)
    } catch (error) {
      await m.reply("✕ " + error.message + "\nContoh: " + usedPrefix + command + " 7 30")
    }
  }

  handler.help = ["cekmb [hari_mingguan] [hari_bulanan]"]
  handler.tags = ["freefire"]
  handler.command = ["cekmb", "ffmb", "membershipff", "cekmembership"]
  handler.limit = 1
  return handler
})
