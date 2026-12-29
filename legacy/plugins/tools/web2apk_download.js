// DAFZZ BOT — Download APK hasil build lokal
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["web2apk_download", "apkdownload", "getapk", "downloadapk"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Unduh APK yang sudah dibangun secara lokal.",
  usage: ".apkdownload <build_id>"
}
const __vdir = __dirname.split("\\").join("/")
module.exports = __vx.plugin("vxnew/tools/web2apk_download", __meta, async function () {
  const fs = require("fs")
  const path = require("path")

  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const buildId = String(text || "").trim().toLowerCase()
    if (!/^[a-f0-9]{10}$/.test(buildId)) {
      return m.reply("⌜ APK DOWNLOAD LOKAL ⌟\n\nContoh: " + usedPrefix + command + " 1a2b3c4d5e")
    }

    try {
      const jobDir = path.join(process.cwd(), "database", "web2apk")
      const jobsFile = path.join(jobDir, "jobs.json")
      const jobs = JSON.parse(await fs.promises.readFile(jobsFile, "utf8"))
      const job = jobs[buildId]
      if (!job) throw new Error("Build ID tidak ditemukan atau sudah kedaluwarsa.")
      const apkPath = path.join(jobDir, buildId + ".apk")
      if (!fs.existsSync(apkPath)) throw new Error("File APK lokal tidak ditemukan. Jalankan build ulang.")

      const buffer = await fs.promises.readFile(apkPath)
      if (!buffer.length) throw new Error("File APK kosong.")
      await conn.sendMessage(m.chat, {
        document: buffer,
        fileName: job.fileName || "DAFZZ-WebApp.apk",
        mimetype: "application/vnd.android.package-archive",
        caption:
          "⌜ APK SIAP DIUNDUH ⌟\n\n" +
          "Nama: " + job.name + "\n" +
          "URL: " + job.url + "\n" +
          "Build ID: " + buildId + "\n" +
          "Ukuran: " + (buffer.length / (1024 * 1024)).toFixed(2) + " MB\n" +
          "Build lokal • tanpa VXAPI"
      }, { quoted: m })
    } catch (error) {
      console.error("[APK DOWNLOAD LOCAL]", error)
      await m.reply("✕ APK download gagal: " + (error?.message || error))
    }
  }

  handler.help = ["apkdownload <build_id>"]
  handler.tags = ["tools"]
  handler.command = /^(web2apk_download|apkdownload|getapk|downloadapk)$/i
  handler.limit = 1
  return handler
})
