// DAFZZ BOT — Local Cloudflare configuration and runtime status
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["cf-stats", "cfstats", "bycfstats"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Periksa status konfigurasi Cloudflare dan resource runtime lokal.",
  usage: ".cf-stats"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/cf-stats", __meta, async function () {
  const os = require("os")

  function bytes(value) {
    const n = Number(value) || 0
    if (n < 1024) return n + " B"
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB"
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " MB"
    return (n / 1024 / 1024 / 1024).toFixed(2) + " GB"
  }

  function duration(seconds) {
    let s = Math.floor(Number(seconds) || 0)
    const days = Math.floor(s / 86400); s %= 86400
    const hours = Math.floor(s / 3600); s %= 3600
    const minutes = Math.floor(s / 60); s %= 60
    return [days && days + " hari", hours && hours + " jam", minutes && minutes + " menit", s + " detik"].filter(Boolean).join(" ")
  }

  const handler = async (m) => {
    try {
      const memory = process.memoryUsage()
      const totalMemory = os.totalmem()
      const freeMemory = os.freemem()
      const zoneId = String(global.cloudflareZoneId || "").trim()
      const token = String(global.cloudflareApiToken || "").trim()
      const domain = String(global.cloudflareDomain || "").trim()

      const lines = [
        "⌜ CLOUDFLARE • LOCAL STATUS ⌟",
        "",
        "Konfigurasi Cloudflare:",
        "◦ Zone ID: " + (zoneId ? "Tersedia" : "Belum diatur"),
        "◦ API Token: " + (token ? "Tersedia (disembunyikan)" : "Belum diatur"),
        "◦ Domain: " + (domain || "Belum diatur"),
        "",
        "Runtime bot:",
        "◦ Node.js: " + process.version,
        "◦ Platform: " + process.platform + " / " + process.arch,
        "◦ CPU: " + os.cpus().length + " core",
        "◦ Uptime: " + duration(process.uptime()),
        "◦ RAM proses: " + bytes(memory.rss),
        "◦ Heap terpakai: " + bytes(memory.heapUsed) + " / " + bytes(memory.heapTotal),
        "◦ RAM perangkat: " + bytes(totalMemory - freeMemory) + " / " + bytes(totalMemory),
        "",
        "Data diambil langsung dari konfigurasi dan proses lokal.",
        "Tidak ada koneksi VXAPI dan tidak menampilkan token rahasia."
      ]
      await m.reply(lines.join("\n"))
    } catch (error) {
      console.error("[CF-STATS LOCAL]", error)
      await m.reply("✕ Gagal membaca status lokal: " + (error?.message || error))
    }
  }

  handler.help = ["cf-stats", "cfstats"]
  handler.tags = ["tools"]
  handler.command = /^(cf-stats|cfstats|bycfstats)$/i
  handler.limit = 1
  return handler
})
