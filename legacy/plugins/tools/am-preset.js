/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { chromium } = require('playwright')

let waInteractive = null
try { waInteractive = require('itsukilib') } catch (_) {}

const RUNTIME_URL = 'https://am.zervida.my.id/runtime/preset.html'
const MAX_XML_BYTES = 12 * 1024 * 1024
const MAX_OUTPUT_BYTES = 90 * 1024 * 1024
const MAX_RENDER_MS = 10 * 60 * 1000
const MAX_QUEUE_PER_USER = 1
const jobs = new Map()
const queue = []
let workerBusy = false

const pluginConfig = {
  name: 'namrender',
  alias: ['dinomdam', 'namdl', 'namxml', 'nampreview', 'namstatus', 'namcancel', 'namdebug', 'namhelp'],
  category: 'tools',
  description: 'Advanced Alight Motion preset renderer & XML inspector',
  usage: '.dinomdam | .namrender <link> | .namxml (reply XML) | .namstatus | .namcancel',
  example: '.namrender https://alightcreative.com/am/share/...',
  isOwner: false,
  isPremium: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const bar = (value, total = 100, size = 12) => {
  const n = Math.max(0, Math.min(size, Math.round((value / total) * size)))
  return '▰'.repeat(n) + '▱'.repeat(size - n)
}
const stamp = () => new Date().toLocaleTimeString('id-ID', { hour12: false })
async function safeReact(m, emoji) { try { if (typeof m.react === 'function') await m.react(emoji) } catch (_) {} }

function getCommand(m) {
  const raw = String(m.text || m.body || '').trim()
  const prefix = String(m.prefix || '.')
  const first = raw.split(/\s+/)[0] || ''
  return first.startsWith(prefix) ? first.slice(prefix.length).toLowerCase() : first.toLowerCase()
}
function getArgs(m) {
  return String(m.text || m.body || '').trim().split(/\s+/).slice(1).join(' ').trim()
}
function validShareUrl(raw) {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' && ['alightcreative.com', 'www.alightcreative.com'].includes(u.hostname) && /^\/am\/share\//.test(u.pathname)
  } catch (_) { return false }
}
function escapeText(value) {
  return String(value ?? '-').replace(/[\u0000-\u001f]/g, ' ').slice(0, 180)
}

function menuText(prefix = '.') {
  return [
    '╭━━━〔 ▣ *ARAA AM PRESET ENGINE* 〕',
    '┃',
    '┃ ᴘʀᴇsᴇᴛ ᴛᴏᴏʟs · ʀᴜɴᴛɪᴍᴇ ʙʀɪᴅɢᴇ',
    '┃',
    '┃ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    `┃ ${prefix}namrender <link>`,
    '┃ Render preset ke MP4',
    `┃ ⇩ ${prefix}namdl <link>`,
    '┃ Alias render & kirim hasil',
    `┃ ${prefix}namxml`,
    '┃ Balas file XML untuk inspeksi',
    `┃ ${prefix}namstatus`,
    '┃ Cek status antrean/render',
    `┃ ${prefix}namcancel`,
    '┃ Batalkan proses milikmu',
    `┃ ${prefix}namdebug`,
    '┃ Cek kompatibilitas runtime',
    '┃',
    '╰┈┈┈┈┈┈┈┈⬡',
    '',
    '_Kirim link share Alight Motion yang dapat diakses publik._'
  ].join('\n')
}

async function sendMenu(m, sock) {
  const prefix = String(m.prefix || '.')
  const body = menuText(prefix)
  try {
    if (waInteractive?.generateWAMessageFromContent && waInteractive?.proto && sock.relayMessage) {
      const { generateWAMessageFromContent, proto } = waInteractive
      const buttons = [
        ['quick_reply', { display_text: '▣ Render Preset', id: `${prefix}namrender` }],
        ['quick_reply', { display_text: ' Status Job', id: `${prefix}namstatus` }],
        ['quick_reply', { display_text: ' Panduan', id: `${prefix}namhelp` }]
      ].map(([name, params]) => ({ name, buttonParamsJson: JSON.stringify(params) }))
      const msg = generateWAMessageFromContent(m.chat, {
        viewOnceMessage: {
          message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: proto.Message.InteractiveMessage.fromObject({
              body: proto.Message.InteractiveMessage.Body.fromObject({ text: body }),
              footer: proto.Message.InteractiveMessage.Footer.fromObject({ text: 'DAFZZ BOT • AM Engine' }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({ buttons })
            })
          }
        }
      }, { userJid: m.sender, quoted: m })
      return sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    }
  } catch (error) {
    console.warn('[am-preset] interactive menu fallback:', error.message)
  }
  return m.reply(body)
}

async function sendProgress(sock, job, percent, title, detail) {
  job.percent = Math.max(0, Math.min(100, percent))
  job.stage = title
  const text = [
    '╭━━━〔 ⌁ *ARAA AM ENGINE* 〕',
    `┃ Job : ${job.id}`,
    `┃ ${title}`,
    `┃ [${bar(job.percent)}] *${job.percent}%*`,
    `┃ ${detail || 'Please wait...'}`,
    `┃ Waktu: ${stamp()}`,
    '╰┈┈┈┈┈┈┈┈⬡'
  ].join('\n')
  try {
    if (job.progressKey) {
      await sock.sendMessage(job.chat, { text, edit: job.progressKey })
    } else {
      const sent = await sock.sendMessage(job.chat, { text }, { quoted: job.quoted })
      job.progressKey = sent?.key || null
    }
  } catch (_) {
    if (!job.progressKey) {
      try {
        const sent = await sock.sendMessage(job.chat, { text }, { quoted: job.quoted })
        job.progressKey = sent?.key || null
      } catch (_) {}
    }
  }
}

function parseXmlInfo(xml) {
  const root = xml.match(/<scene\b([^>]*)>/i)
  if (!root) throw new Error('Elemen <scene> tidak ditemukan. File bukan XML project yang dikenali.')
  const attrs = {}
  const attrRe = /([\w:-]+)\s*=\s*(["'])(.*?)\2/g
  let match
  while ((match = attrRe.exec(root[1]))) attrs[match[1]] = match[3]
  const count = pattern => (xml.match(pattern) || []).length
  const effectNames = [...new Set(xml.match(/com\.alightcreative\.effects\.[\w.-]+/g) || [])]
  const totalMs = Number(attrs.totalTime || 0)
  return {
    title: attrs.title || 'Untitled project',
    width: attrs.width || '?', height: attrs.height || '?', fps: attrs.fps || '?',
    duration: Number.isFinite(totalMs) && totalMs > 0 ? (totalMs / 1000).toFixed(2) : '?',
    version: attrs.amver || '?',
    layers: count(/<(?:layer|shape|text|image|video|audio)\b/gi),
    media: count(/<(?:asset|media)\b/gi), effects: effectNames.length
  }
}
function xmlCard(i) {
  return [
    '╭┈┈⬡「 *xᴍʟ ᴘʀᴏᴊᴇᴄᴛ ɪɴsᴘᴇᴄᴛᴏʀ* 」',
    `┃ ▣ Nama : ${escapeText(i.title)}`,
    `┃ ▣ Canvas : ${i.width} × ${i.height}`,
    `┃ FPS : ${i.fps}`,
    `┃ ◷ Durasi : ${i.duration}s`,
    `┃ ▣ AM Ver : ${i.version}`,
    '┃ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    `┃ Layer : ${i.layers}`,
    `┃ Media : ${i.media}`,
    `┃ ✦ Efek : ${i.effects}`,
    '╰┈┈┈┈┈┈┈┈⬡'
  ].join('\n')
}
async function inspectXml(m) {
  const target = m.quoted || m
  const mime = target?.mimetype || target?.msg?.mimetype || target?.message?.[target?.type]?.mimetype || ''
  const filename = target?.fileName || target?.msg?.fileName || target?.message?.[target?.type]?.fileName || ''
  if (typeof target?.download !== 'function' || !(String(mime).includes('xml') || /\.xml$/i.test(filename))) {
    return m.reply('Balas dokumen XML Alight Motion dengan perintah *.namxml*.')
  }
  const file = await target.download()
  if (!file?.length || file.length > MAX_XML_BYTES) throw new Error('File kosong atau melebihi batas 12 MB.')
  return m.reply(xmlCard(parseXmlInfo(file.toString('utf8'))))
}

async function inspectRuntime(page) {
  return page.evaluate(() => {
    const am = window.AM
    return {
      title: document.title,
      readyState: document.readyState,
      bridgeFound: !!am,
      methods: am ? Object.keys(am).filter(k => typeof am[k] === 'function').slice(0, 80) : [],
      controls: [...document.querySelectorAll('button')].map(b => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 50),
      webgl: (() => {
        try {
          const c = document.createElement('canvas')
          return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))
        } catch (_) { return false }
      })()
    }
  })
}

async function launchRuntime(job) {
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required'
    ]
  })
  job.browser = browser
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 }, acceptDownloads: true })
  page.setDefaultTimeout(45000)
  page.on('console', msg => {
    if (msg.type() === 'error') job.lastConsoleError = msg.text().slice(0, 300)
  })
  page.on('pageerror', error => { job.lastPageError = error.message.slice(0, 300) })
  await page.goto(RUNTIME_URL, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(2500)
  return { browser, page }
}

async function renderShare(job, sock) {
  let browser
  try {
    await sendProgress(sock, job, 8, 'Menyiapkan Chromium', 'Membuka runtime preset di browser headless.')
    const runtime = await launchRuntime(job)
    browser = runtime.browser
    const page = runtime.page
    await sendProgress(sock, job, 18, 'Memeriksa runtime', 'Memvalidasi bridge renderer dan dukungan WebGL.')
    const info = await inspectRuntime(page)
    job.runtimeInfo = info
    if (!info.bridgeFound || !info.methods.includes('loadPreset') || !info.methods.includes('renderVideo')) {
      throw new Error(
        'Runtime website tidak mengekspos API AM.loadPreset() dan AM.renderVideo() yang dibutuhkan. ' +
        'Renderer tidak dapat dijalankan otomatis dengan aman. Gunakan .amdebug untuk melihat hasil pemeriksaan.'
      )
    }
    await sendProgress(sock, job, 30, 'Memuat preset', 'Mengirim link share ke runtime Alight Motion.')
    await page.evaluate(async () => {
      if (typeof window.AM.stopDefaultLoad === 'function') await window.AM.stopDefaultLoad()
    })
    await page.evaluate(async url => window.AM.loadPreset(url), job.url)
    if (job.cancelled) throw new Error('Proses dibatalkan oleh pengguna.')
    await sendProgress(sock, job, 48, 'Preset dimuat', 'Menyiapkan renderer dan parameter ekspor.')
    const renderPromise = page.evaluate(async () => window.AM.renderVideo({ resolution: 720, fps: 30, quality: 'high' }))
    const timeoutPromise = new Promise((_, reject) => {
      job.renderTimeout = setTimeout(() => reject(new Error('Render melewati batas waktu 10 menit.')), MAX_RENDER_MS)
    })
    const result = await Promise.race([renderPromise, timeoutPromise])
    clearTimeout(job.renderTimeout)
    if (job.cancelled) throw new Error('Proses dibatalkan oleh pengguna.')
    await sendProgress(sock, job, 88, 'Finalisasi video', 'Memvalidasi data hasil render.')
    let output
    if (Buffer.isBuffer(result)) output = result
    else if (result instanceof Uint8Array) output = Buffer.from(result)
    else if (typeof result?.base64 === 'string') output = Buffer.from(result.base64.split(',').pop(), 'base64')
    else if (typeof result?.dataUrl === 'string') output = Buffer.from(result.dataUrl.split(',').pop(), 'base64')
    else if (typeof result === 'string' && result.startsWith('data:')) output = Buffer.from(result.split(',').pop(), 'base64')
    else if (result?.blob && typeof result.blob === 'string') output = Buffer.from(result.blob.split(',').pop(), 'base64')
    if (!output?.length) throw new Error('Renderer tidak mengembalikan MP4 yang dapat dibaca. API mungkin telah berubah.')
    if (output.length > MAX_OUTPUT_BYTES) throw new Error('Video melebihi batas pengiriman 90 MB.')
    return output
  } finally {
    if (job.renderTimeout) clearTimeout(job.renderTimeout)
    job.browser = null
    if (browser) await browser.close().catch(() => {})
  }
}

async function processQueue(sock) {
  if (workerBusy) return
  workerBusy = true
  try {
    while (queue.length) {
      const job = queue.shift()
      if (!job || job.cancelled) continue
      job.status = 'running'
      job.startedAt = Date.now()
      try {
        const video = await renderShare(job, sock)
        if (job.cancelled) throw new Error('Proses dibatalkan oleh pengguna.')
        await sendProgress(sock, job, 96, 'Mengirim MP4', 'Video siap dikirim ke percakapan ini.')
        await sock.sendMessage(job.chat, {
          video,
          mimetype: 'video/mp4',
          fileName: `dino-am-${job.id}.mp4`,
          caption: [
            '╭━━━〔 ✓ *RENDER BERHASIL* 〕',
            '┃ Preset berhasil diproses.',
            `┃ Job: ${job.id}`,
            `┃ Durasi proses: ${Math.max(1, Math.round((Date.now() - job.startedAt) / 1000))} detik`,
            '╰┈┈┈┈┈┈┈┈⬡',
            '_DAFZZ BOT AM PRESET ENGINE_'
          ].join('\n')
        }, { quoted: job.quoted })
        job.status = 'done'
        job.percent = 100
        await sendProgress(sock, job, 100, 'Selesai', 'MP4 berhasil dikirim.')
      } catch (error) {
        job.status = job.cancelled ? 'cancelled' : 'failed'
        job.error = error.message || 'Unknown error'
        const failText = [
          '╭━━━〔 ✕ *AM RENDER FAILED* 〕',
          `┃ Job: ${job.id}`,
          `┃ Tahap: ${escapeText(job.stage)}`,
          `┃ Error: ${escapeText(job.error)}`,
          '╰┈┈┈┈┈┈┈┈⬡',
          '_Gunakan .amdebug untuk memeriksa runtime._'
        ].join('\n')
        try {
          if (job.progressKey) await sock.sendMessage(job.chat, { text: failText, edit: job.progressKey })
          else await sock.sendMessage(job.chat, { text: failText }, { quoted: job.quoted })
        } catch (_) {}
      } finally {
        job.finishedAt = Date.now()
        job.browser = null
        setTimeout(() => {
          const key = `${job.chat}:${job.sender}`
          if (jobs.get(key) === job && !['queued', 'running'].includes(job.status)) jobs.delete(key)
        }, 6 * 60 * 60 * 1000).unref?.()
      }
    }
  } finally {
    workerBusy = false
    if (queue.length) processQueue(sock).catch(console.error)
  }
}

async function startRender(m, sock, url) {
  if (!url || !validShareUrl(url)) {
    return m.reply(`╭━━〔 ⌘ LINK PRESET 〕\n┃ Kirim link share Alight Motion yang valid.\n╰━━━━━━━━━━━━\n\nContoh:\n${m.prefix || '.'}amrender https://alightcreative.com/am/share/...`)
  }
  const key = `${m.chat}:${m.sender}`
  const previous = jobs.get(key)
  if (previous && ['queued', 'running'].includes(previous.status)) {
    return m.reply(`Kamu masih memiliki job aktif *${previous.id}*.\nGunakan *.namstatus* atau *.namcancel* terlebih dahulu.`)
  }
  const waiting = queue.filter(j => !j.cancelled).length
  const job = {
    id: crypto.randomBytes(4).toString('hex').toUpperCase(),
    chat: m.chat, sender: m.sender, quoted: m, url,
    status: 'queued', stage: 'Menunggu antrean', percent: 0,
    createdAt: Date.now(), cancelled: false, progressKey: null
  }
  jobs.set(key, job)
  queue.push(job)
  await sendProgress(sock, job, 0, 'Masuk antrean', `Posisi antrean: ${waiting + (workerBusy ? 2 : 1)} · Resolusi target 720p / 30 FPS.`)
  processQueue(sock).catch(error => console.error('[am-preset] queue error:', error))
}

async function runtimeDebug(m, sock) {
  await safeReact(m, '')
  let browser
  try {
    const launched = await launchRuntime({})
    browser = launched.browser
    const info = await inspectRuntime(launched.page)
    const text = [
      '╭━━━〔 *RUNTIME DIAGNOSTIC* 〕',
      `┃ Page : ${escapeText(info.title)}`,
      `┃ State: ${info.readyState}`,
      `┃ AM Bridge: ${info.bridgeFound ? 'FOUND' : 'NOT FOUND'}`,
      `┃ WebGL: ${info.webgl ? 'AVAILABLE' : 'UNAVAILABLE'}`,
      '┃ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
      '┃ Methods:',
      ...(info.methods.length ? info.methods.map(x => `┃ • ${x}`) : ['┃ • (tidak terdeteksi)']),
      '┃ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
      '┃ Tombol halaman:',
      ...(info.controls.length ? info.controls.slice(0, 18).map(x => `┃ • ${escapeText(x)}`) : ['┃ • -']),
      '╰┈┈┈┈┈┈┈┈⬡',
      '_Diagnostik hanya membaca API dan elemen publik halaman._'
    ].join('\n')
    return m.reply(text)
  } catch (error) {
    return m.reply(`✕ Runtime diagnostic gagal: ${error.message}`)
  } finally {
    if (browser) await browser.close().catch(() => {})
    await safeReact(m, '✓')
  }
}

async function handler(m, { sock }) {
  const command = getCommand(m)
  try {
    if (command === 'nakanoam' || command === 'namhelp') return sendMenu(m, sock)
    if (command === 'namxml') {
      await safeReact(m, '⌕')
      const result = await inspectXml(m)
      await safeReact(m, '✓')
      return result
    }
    if (command === 'namdebug') return runtimeDebug(m, sock)

    const key = `${m.chat}:${m.sender}`
    const job = jobs.get(key)
    if (command === 'namstatus') {
      if (!job) return m.reply('Belum ada riwayat job AM. Jalankan *.namrender <link>* untuk memulai.')
      const elapsed = Math.max(0, Math.round(((job.finishedAt || Date.now()) - job.createdAt) / 1000))
      return m.reply([
        '╭━━━〔 *AM JOB STATUS* 〕',
        `┃ ID : ${job.id}`,
        `┃ Status : ${job.status.toUpperCase()}`,
        `┃ Progress: ${bar(job.percent || 0)} ${job.percent || 0}%`,
        `┃ Tahap : ${escapeText(job.stage)}`,
        `┃ Waktu : ${elapsed}s`,
        job.error ? `┃ Error : ${escapeText(job.error)}` : '',
        '╰┈┈┈┈┈┈┈┈⬡'
      ].filter(Boolean).join('\n'))
    }
    if (command === 'namcancel') {
      if (!job || !['queued', 'running'].includes(job.status)) return m.reply('Tidak ada job aktif yang bisa dibatalkan.')
      job.cancelled = true
      job.status = 'cancelled'
      if (job.browser) await job.browser.close().catch(() => {})
      const index = queue.indexOf(job)
      if (index >= 0) queue.splice(index, 1)
      await safeReact(m, '')
      return m.reply(` Job *${job.id}* ditandai untuk dibatalkan.`)
    }
    if (command === 'nampreview') {
      return m.reply('Preview frame belum tersedia melalui API runtime yang dapat diverifikasi. Gunakan *.namdebug* untuk melihat kemampuan runtime.')
    }
    if (command === 'namrender' || command === 'namdl') {
      await safeReact(m, '▣')
      return startRender(m, sock, getArgs(m))
    }
  } catch (error) {
    console.error('[DINO AM PRESET]', error)
    await safeReact(m, '✕')
    return m.reply(`✕ *ARAA AM ENGINE*\n${escapeText(error.message)}`)
  }
}

module.exports = { pluginConfig, config: pluginConfig, handler }