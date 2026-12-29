// DAFZZ BOT — URL safety heuristics (lokal, tanpa VXAPI)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["urlscan", "ceklink", "scanlink", "safelink"],
  category: "tools",
  owner: false,
  group: false,
  admin: false,
  botAdmin: false,
  desc: "Pemeriksaan struktur URL secara lokal (heuristik, bukan antivirus).",
  usage: ".urlscan <url>"
}
module.exports = __vx.plugin("vxnew/tools/urlscan", __meta, async function () {
  const net = require("net")

  function inspectUrl(raw) {
    const input = String(raw || "").trim()
    if (!input || input.length > 2048) throw new Error("URL kosong atau terlalu panjang.")
    const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : "https://" + input
    let url
    try { url = new URL(candidate) } catch { throw new Error("Format URL tidak valid.") }
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Hanya URL HTTP/HTTPS yang diperiksa.")
    if (url.username || url.password) throw new Error("URL berisi kredensial tersembunyi.")
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "")
    if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
      throw new Error("Host lokal/internal tidak dapat diperiksa.")
    }

    const flags = []
    const ipVersion = net.isIP(host)
    if (ipVersion === 4) {
      const octets = host.split(".").map(Number)
      const [a, b] = octets
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
          a >= 224) {
        throw new Error("Alamat IP privat/khusus tidak dapat diperiksa.")
      }
      flags.push("URL menggunakan alamat IP langsung")
    } else if (ipVersion === 6) {
      throw new Error("Alamat IPv6 langsung tidak didukung oleh pemeriksaan ini.")
    }

    if (url.protocol !== "https:") flags.push("Tidak menggunakan HTTPS")
    if (host.startsWith("xn--") || host.split(".").some((part) => part.startsWith("xn--"))) {
      flags.push("Nama domain memakai Punycode")
    }
    if (host.split(".").length >= 5) flags.push("Subdomain sangat panjang")
    if (url.port && !["80", "443"].includes(url.port)) flags.push("Menggunakan port nonstandar")
    if (url.hostname.length > 100) flags.push("Hostname sangat panjang")
    if (/%[0-9a-f]{2}/i.test(url.pathname + url.search)) flags.push("Memakai encoding URL")
    if (/(login|verify|wallet|password|account|secure|update|bonus|gift|claim|free)/i.test(host + url.pathname)) {
      flags.push("Memuat kata yang sering dipakai pada tautan umpan")
    }
    if (/(bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|shorturl\.at)$/i.test(host)) {
      flags.push("Menggunakan layanan pemendek tautan")
    }

    const risk = flags.length >= 3 ? "Perlu diwaspadai" : flags.length ? "Ada indikator mencurigakan" : "Tidak ada indikator dasar yang terdeteksi"
    return { url: url.href, host, flags, risk }
  }

  const handler = async (m, { text, usedPrefix, command }) => {
    if (!text) {
      return m.reply(
        "⌜ URL CHECK • LOCAL ⌟\n\n" +
        "Contoh: " + usedPrefix + command + " https://example.com\n\n" +
        "Pemeriksaan ini hanya heuristik struktur URL; bukan pemindaian malware/phishing berbasis database."
      )
    }
    try {
      const result = inspectUrl(text)
      const lines = [
        "⌜ HASIL PEMERIKSAAN URL ⌟",
        "",
        "Target: " + result.url,
        "Domain: " + result.host,
        "Indikasi: " + result.flags.length,
        "Penilaian: " + result.risk,
        ""
      ]
      if (result.flags.length) {
        for (const flag of result.flags) lines.push("• " + flag)
      } else {
        lines.push("• Tidak ada indikator struktur dasar yang terdeteksi.")
      }
      lines.push("")
      lines.push("_Catatan: hasil tanpa indikator bukan jaminan URL aman. Jangan masukkan password, OTP, atau data pribadi pada tautan yang tidak dipercaya._")
      lines.push("Pemeriksaan lokal • tanpa VXAPI")
      await m.reply(lines.join("\n"))
    } catch (error) {
      await m.reply("✕ URL tidak dapat diperiksa: " + (error?.message || error))
    }
  }

  handler.help = ["urlscan <url>", "ceklink <url>"]
  handler.tags = ["tools"]
  handler.command = /^(urlscan|ceklink|scanlink|safelink)$/i
  handler.limit = 1
  return handler
})
