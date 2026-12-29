// DAFZZ BOT — public sitekey inspector. Reads public page source only; no CAPTCHA solving/bypass.
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  command: ["sitekey", "getsitekey", "extractsitekey"],
  category: "tools",
  owner: false, group: false, admin: false, botAdmin: false,
  desc: "Deteksi identifier sitekey publik pada source HTML.",
  usage: ".sitekey <url publik>"
}
module.exports = __vx.plugin("vxnew/tools/sitekey", __meta, async function () {
  const dns = require("dns").promises
  const net = require("net")
  function isPrivateAddress(address) {
    const ip = String(address || "").toLowerCase().split("%")[0]
    if (net.isIP(ip) === 4) {
      const p = ip.split(".").map(Number)
      return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
        (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
        (p[0] === 192 && p[1] === 168) || p[0] >= 224
    }
    if (net.isIP(ip) === 6) return ip === "::1" || ip === "::" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:") || ip.startsWith("ff") || ip.startsWith("::ffff:") || ip.startsWith("2001:db8:")
    return true
  }
  async function assertPublicHost(url) {
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Hanya URL HTTP/HTTPS yang didukung.")
    if (url.username || url.password) throw new Error("URL dengan kredensial tidak diizinkan.")
    const host = url.hostname.replace(/^\[|\]$/g, "")
    if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) throw new Error("Host lokal tidak diizinkan.")
    if ((url.protocol === "http:" && url.port && url.port !== "80") || (url.protocol === "https:" && url.port && url.port !== "443")) throw new Error("Port nonstandar tidak diizinkan.")
    if (net.isIP(host)) {
      if (isPrivateAddress(host)) throw new Error("Alamat IP privat tidak diizinkan.")
      return
    }
    const records = await dns.lookup(host, { all: true, verbatim: true })
    if (!records.length || records.some(record => isPrivateAddress(record.address))) throw new Error("Host tidak mengarah ke alamat publik yang aman.")
  }
  async function fetchPublicHtml(input) {
    let url = new URL(input)
    for (let attempt = 0; attempt < 4; attempt++) {
      await assertPublicHost(url)
      const response = await fetch(url, {
        redirect: "manual",
        headers: { accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "user-agent": "Mozilla/5.0 (compatible; DAFZZSitekeyInspector/1.0)" },
        signal: AbortSignal.timeout(12000)
      })
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location")
        if (!location) throw new Error("Redirect tanpa lokasi tujuan.")
        url = new URL(location, url)
        continue
      }
      if (!response.ok) throw new Error("Target merespons HTTP " + response.status + ".")
      const type = String(response.headers.get("content-type") || "").toLowerCase()
      if (type && !type.includes("text/html") && !type.includes("xhtml")) throw new Error("URL target bukan halaman HTML.")
      const length = Number(response.headers.get("content-length") || 0)
      if (length > 2 * 1024 * 1024) throw new Error("HTML terlalu besar (maksimal 2 MB).")
      const html = await response.text()
      if (Buffer.byteLength(html, "utf8") > 2 * 1024 * 1024) throw new Error("HTML terlalu besar (maksimal 2 MB).")
      return { html, url: url.toString() }
    }
    throw new Error("Terlalu banyak redirect.")
  }
  function extractKeys(html) {
    const found = []
    const add = (type, key, source) => {
      if (!key || key.length > 300 || found.some(item => item.key === key)) return
      found.push({ type, key, source })
    }
    // Read data-sitekey only from actual HTML element attributes, then classify
    // by the widget's public class/id so generic keys aren't mislabeled.
    const tags = /<[a-z][^>]*>/gi
    let match
    while ((match = tags.exec(html))) {
      const tag = match[0]
      const keyMatch = tag.match(/\\bdata-sitekey\\s*=\\s*["']([^"']+)["']/i)
      if (!keyMatch) continue
      const lower = tag.toLowerCase()
      const type = /cf-turnstile|cloudflare/i.test(lower) ? "Cloudflare Turnstile" :
        (/h-captcha|hcaptcha/i.test(lower) ? "hCaptcha" :
          (/g-recaptcha|recaptcha/i.test(lower) ? "reCAPTCHA" : "Sitekey publik (widget tidak teridentifikasi)"))
      add(type, keyMatch[1], "atribut data-sitekey")
    }
    const recaptchaScripts = /(?:recaptcha|enterprise)\\.js[^"'\\s>]*[?&]render=([A-Za-z0-9_-]+)/gi
    while ((match = recaptchaScripts.exec(html))) add("reCAPTCHA v3/Enterprise", match[1], "parameter render pada script")
    const iframe = /<iframe[^>]+src\\s*=\\s*["']([^"']+)["']/gi
    while ((match = iframe.exec(html))) {
      try {
        const src = new URL(match[1], "https://placeholder.invalid")
        if (/recaptcha/i.test(src.href)) add("reCAPTCHA", src.searchParams.get("k") || src.searchParams.get("render"), "parameter iframe")
        if (/challenges\\.cloudflare\\.com/i.test(src.hostname)) add("Cloudflare Turnstile", src.searchParams.get("sitekey") || src.searchParams.get("k"), "parameter iframe")
      } catch {}
    }
    const config = /(?:sitekey|site_key)\\s*[:=]\\s*["']([A-Za-z0-9_-]{8,300})["']/gi
    while ((match = config.exec(html))) add("Sitekey (konfigurasi publik)", match[1], "konfigurasi JavaScript/HTML")
    return found
  }
  const handler = async (m, { conn, text, usedPrefix, command }) => {
    const input = String(text || "").trim()
    if (!input) return m.reply("⌜ PUBLIC SITEKEY INSPECTOR ⌟\n\nContoh: " + usedPrefix + command + " https://example.com")
    try {
      const parsed = new URL(input)
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Masukkan URL HTTP/HTTPS.")
      await conn.sendMessage(m.chat, { react: { text: "◌", key: m.key } })
      const page = await fetchPublicHtml(parsed.toString())
      const keys = extractKeys(page.html)
      if (!keys.length) throw new Error("Tidak ditemukan sitekey pada HTML publik halaman tersebut. Sitekey yang dimuat dinamis mungkin tidak terlihat dari source awal.")
      let output = "⌜ PUBLIC SITEKEY FOUND ⌟\n\nTarget: " + page.url + "\nDitemukan: " + keys.length + " identifier\n\n"
      for (let i = 0; i < keys.length; i++) {
        output += "*" + (i + 1) + ". " + keys[i].type + "*\nSumber: " + keys[i].source + "\nSitekey: " + keys[i].key + "\n\n"
      }
      output += "_Hanya membaca identifier publik dari source HTML. Tidak membuat token, menyelesaikan challenge, atau melewati proteksi CAPTCHA._"
      await m.reply(output.trim())
      await conn.sendMessage(m.chat, { react: { text: "✓", key: m.key } })
    } catch (e) {
      console.error("[SITEKEY INSPECTOR]", e)
      await conn.sendMessage(m.chat, { react: { text: "✕", key: m.key } }).catch(() => {})
      await m.reply("✕ Sitekey inspector gagal: " + (e.message || e))
    }
  }
  handler.help = ["sitekey <url publik>"]
  handler.tags = ["tools"]
  handler.command = /^(sitekey|getsitekey|extractsitekey)$/i
  handler.limit = 1
  return handler
})
