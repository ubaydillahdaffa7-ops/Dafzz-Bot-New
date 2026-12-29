const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["systeminfo"], category: "maker",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Informasi runtime Node.js dan sistem operasi secara lokal.",
  usage: ".systeminfo"
}
module.exports = __vx.plugin("vxnew/maker/systeminfo", __meta, async function () {
  const os = require("node:os")
  const path = require("node:path")
  const formatBytes = value => {
    if (!Number.isFinite(value)) return "-"
    const units = ["B", "KB", "MB", "GB", "TB"]
    let n = value, i = 0
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++ }
    return n.toFixed(i ? 2 : 0) + " " + units[i]
  }
  const formatUptime = value => {
    const s = Math.floor(value)
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600)
    const m = Math.floor((s % 3600) / 60), sec = s % 60
    return [d ? d + "h" : "", h ? h + "j" : "", m ? m + "m" : "", sec + "d"].filter(Boolean).join(" ")
  }
  const handler = async (m) => {
    const mem = process.memoryUsage()
    const cpus = os.cpus()
    const text = [
      "⌜ DAFZZ BOT • SYSTEM INFO ⌟",
      "",
      "▸ Node.js       : " + process.version,
      "▸ V8            : " + process.versions.v8,
      "▸ Platform      : " + process.platform,
      "▸ Architecture  : " + process.arch,
      "▸ OS            : " + os.type() + " " + os.release(),
      "▸ Hostname      : " + os.hostname(),
      "▸ CPU           : " + (cpus[0]?.model || "Unknown"),
      "▸ CPU Core      : " + cpus.length,
      "",
      "⌜ MEMORY ⌟",
      "▸ Total RAM     : " + formatBytes(os.totalmem()),
      "▸ Free RAM      : " + formatBytes(os.freemem()),
      "▸ Process RSS   : " + formatBytes(mem.rss),
      "▸ Heap Used     : " + formatBytes(mem.heapUsed),
      "▸ Heap Total    : " + formatBytes(mem.heapTotal),
      "",
      "⌜ PROCESS ⌟",
      "▸ PID           : " + process.pid,
      "▸ Process Uptime: " + formatUptime(process.uptime()),
      "▸ System Uptime : " + formatUptime(os.uptime()),
      "▸ Working Dir   : " + path.basename(process.cwd()),
      "",
      "Data diambil langsung dari modul bawaan Node.js (os/process).",
      "Tanpa VXAPI • tanpa API key."
    ].join("\n")
    await m.reply(text)
  }
  handler.help = ["systeminfo"]
  handler.tags = ["maker"]
  handler.command = /^systeminfo$/i
  handler.limit = 1
  return handler
})
