/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

'use strict'

const os = require('os')
const fs = require('fs')
const { execFileSync } = require('child_process')
const { randomUUID } = require('crypto')

const pluginConfig = {
    name: 'pingui',
    alias: [],
    category: 'main',
    description: 'Brutalist animated system monitoring dashboard',
    usage: '.pingui',
    example: '.pingui',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

const HISTORY_MAX = 24
const SAMPLE_INTERVAL = 10_000
const cpuHistory = []
const ramHistory = []
let trackerStarted = false
let trackerTimer = null
let previousNet = null

const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, Number(n) || 0))
const round1 = n => Math.round((Number(n) || 0) * 10) / 10

function formatSize(bytes) {
    const value = Number(bytes)
    if (!Number.isFinite(value) || value <= 0) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
    return `${(value / Math.pow(1024, index)).toFixed(1)} ${units[index]}`
}

function formatTime(seconds) {
    let value = Math.max(0, Math.floor(Number(seconds) || 0))
    const d = Math.floor(value / 86400); value %= 86400
    const h = Math.floor(value / 3600); value %= 3600
    const m = Math.floor(value / 60)
    const s = value % 60
    if (d) return `${d}d ${h}h ${m}m`
    if (h) return `${h}h ${m}m ${s}s`
    return `${m}m ${s}s`
}

function getCpuSnapshot() {
    const cpus = os.cpus() || []
    let total = 0
    let idle = 0
    for (const cpu of cpus) {
        for (const value of Object.values(cpu.times || {})) total += value
        idle += cpu.times?.idle || 0
    }
    return { total, idle }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

async function getCpuPercent(sampleMs = 350) {
    try {
        const first = getCpuSnapshot()
        await sleep(sampleMs)
        const second = getCpuSnapshot()
        const total = second.total - first.total
        const idle = second.idle - first.idle
        if (total <= 0) return clamp((os.loadavg()[0] / Math.max(1, os.cpus().length)) * 100)
        return clamp(((total - idle) / total) * 100)
    } catch {
        return clamp((os.loadavg()[0] / Math.max(1, os.cpus().length)) * 100)
    }
}

function getMemoryStats() {
    const total = os.totalmem()
    const free = os.freemem()
    const used = Math.max(0, total - free)
    return {
        total,
        free,
        used,
        percent: total > 0 ? clamp((used / total) * 100) : 0
    }
}

function getNetworkStats() {
    let activeInterface = 'N/A'
    let totalRx = 0
    let totalTx = 0

    try {
        const interfaces = os.networkInterfaces()
        for (const [name, addresses] of Object.entries(interfaces)) {
            if (name === 'lo' || name.toLowerCase().startsWith('lo')) continue
            if ((addresses || []).some(a => a && a.family === 'IPv4' && !a.internal)) {
                activeInterface = name
                break
            }
        }

        if (process.platform === 'linux') {
            const content = fs.readFileSync('/proc/net/dev', 'utf8')
            for (const line of content.split('\n')) {
                if (!line.includes(':')) continue
                const [rawName, rawValues] = line.split(':')
                const name = rawName.trim()
                if (name === 'lo') continue
                const values = rawValues.trim().split(/\s+/).map(Number)
                if (values.length < 9) continue
                if (activeInterface === 'N/A' || name === activeInterface) {
                    totalRx += values[0] || 0
                    totalTx += values[8] || 0
                    if (activeInterface === 'N/A') activeInterface = name
                }
            }
        }
    } catch {}

    let rxRate = 0
    let txRate = 0
    const now = Date.now()
    if (previousNet) {
        const elapsed = Math.max(1, (now - previousNet.time) / 1000)
        rxRate = Math.max(0, totalRx - previousNet.rx) / elapsed
        txRate = Math.max(0, totalTx - previousNet.tx) / elapsed
    }
    previousNet = { rx: totalRx, tx: totalTx, time: now }

    return { activeInterface, totalRx, totalTx, rxRate, txRate }
}

function getDiskStats() {
    try {
        if (process.platform === 'win32') {
            const output = execFileSync('wmic', [
                'logicaldisk', 'where', 'DeviceID="C:"', 'get', 'Size,FreeSpace', '/format:value'
            ], { encoding: 'utf8', timeout: 2500, stdio: ['ignore', 'pipe', 'ignore'] })
            const free = Number(output.match(/FreeSpace=(\d+)/)?.[1] || 0)
            const total = Number(output.match(/Size=(\d+)/)?.[1] || 0)
            const used = Math.max(0, total - free)
            return { total, used, free, percent: total ? clamp(used / total * 100) : 0 }
        }

        const output = execFileSync('df', ['-Pk', '/'], {
            encoding: 'utf8', timeout: 2500, stdio: ['ignore', 'pipe', 'ignore']
        })
        const row = output.trim().split('\n').slice(-1)[0].trim().split(/\s+/)
        const total = (Number(row[1]) || 0) * 1024
        const used = (Number(row[2]) || 0) * 1024
        const free = Math.max(0, total - used)
        return { total, used, free, percent: total ? clamp(used / total * 100) : 0 }
    } catch {
        return { total: 0, used: 0, free: 0, percent: 0 }
    }
}

function pushHistory(cpu, ram) {
    cpuHistory.push(clamp(cpu))
    ramHistory.push(clamp(ram))
    while (cpuHistory.length > HISTORY_MAX) cpuHistory.shift()
    while (ramHistory.length > HISTORY_MAX) ramHistory.shift()
}

async function trackerSample() {
    const ram = getMemoryStats()
    const cpu = await getCpuPercent(180)
    pushHistory(cpu, ram.percent)
}

function startTracker() {
    if (trackerStarted) return
    trackerStarted = true

    const ram = getMemoryStats()
    for (let i = 0; i < HISTORY_MAX; i++) {
        cpuHistory.push(0)
        ramHistory.push(ram.percent)
    }

    trackerSample().catch(() => {})
    trackerTimer = setInterval(() => {
        trackerSample().catch(err => console.error('[pingui] tracker:', err))
    }, SAMPLE_INTERVAL)

    if (typeof trackerTimer.unref === 'function') trackerTimer.unref()
}

function generateHTML(stats, cpuHist, ramHist) {
    const safeData = JSON.stringify({ stats, cpuHist, ramHist }).replace(/</g, '\\u003c')
    return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#080808">
<title>ARAA // SYSTEM MONITOR</title>
<style>
:root{--bg:#080808;--panel:#111;--panel2:#171717;--line:#343434;--white:#f4f1e9;--muted:#92908b;--pink:#ff3b9d;--purple:#a879ff;--cyan:#5ce1e6;--lime:#c7ff4d;--red:#ff5265;--shadow:5px 5px 0 #000}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg);scroll-behavior:smooth}
body{min-height:100vh;padding:16px;color:var(--white);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background-color:var(--bg);background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:24px 24px;overflow-x:hidden}
body:before{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 10% 0%,rgba(255,59,157,.12),transparent 35%),radial-gradient(ellipse at 100% 90%,rgba(168,121,255,.1),transparent 32%);z-index:0}
button{font:inherit}
.shell{position:relative;z-index:1;width:100%;max-width:520px;margin:0 auto}
.topline{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--white);padding:2px 0 12px;margin-bottom:14px;font-size:9px;font-weight:900;letter-spacing:2px;color:var(--muted)}
.topline b{color:var(--pink)}
.brand{border:2px solid var(--white);background:var(--pink);color:#080808;padding:19px 17px 16px;box-shadow:var(--shadow);position:relative;overflow:hidden}
.brand:after{content:"N";position:absolute;right:9px;top:-33px;font-size:140px;line-height:1;font-weight:1000;color:rgba(0,0,0,.08);font-style:italic}
.brand-kicker{font-size:9px;font-weight:1000;letter-spacing:3px}
.brand h1{font-size:clamp(25px,7vw,38px);line-height:.98;letter-spacing:-1.8px;font-weight:1000;margin:8px 0 10px;text-transform:uppercase}
.brand-foot{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:9px;font-weight:900;letter-spacing:1px;border-top:1px solid rgba(0,0,0,.35);padding-top:9px}
.live{display:inline-flex;align-items:center;gap:7px;background:#080808;color:var(--lime);padding:7px 9px;border:1px solid #080808;font-size:9px;font-weight:1000;letter-spacing:1px}
.live i{width:7px;height:7px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 4px rgba(199,255,77,.15);animation:pulse 1.4s infinite}
@keyframes pulse{50%{opacity:.35;transform:scale(.7)}}
.section-head{display:flex;justify-content:space-between;align-items:end;margin:23px 0 10px}
.section-head h2{font-size:12px;font-weight:1000;letter-spacing:1.8px;text-transform:uppercase}
.section-head span{font-size:8px;color:var(--muted);font-weight:900;letter-spacing:1px}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.metric{background:var(--panel);border:1px solid var(--line);padding:12px 8px 11px;min-width:0;position:relative;box-shadow:3px 3px 0 #000;animation:cardIn .55s both}
.metric:nth-child(2){animation-delay:.08s}.metric:nth-child(3){animation-delay:.16s}
@keyframes cardIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.metric:before{content:"";position:absolute;top:-1px;left:-1px;width:25px;height:3px;background:var(--accent)}
.gauge{width:76px;height:76px;margin:0 auto 8px;position:relative}
.gauge svg{width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
.gauge circle{fill:none;stroke-width:7}
.gauge .track{stroke:#303030}
.gauge .value{stroke:var(--accent);stroke-linecap:butt;stroke-dasharray:201.06;stroke-dashoffset:201.06;transition:stroke-dashoffset 1.35s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 4px var(--accent))}
.gauge-center{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center}
.gauge-num{font-size:17px;font-weight:1000;letter-spacing:-1px}
.gauge-unit{font-size:7px;color:var(--muted);font-weight:900;letter-spacing:1px}
.metric-label{text-align:center;font-size:9px;font-weight:1000;letter-spacing:1.5px}
.metric-state{text-align:center;margin-top:5px;font-size:7px;font-weight:900;color:var(--accent);letter-spacing:1px}
.panel{background:var(--panel);border:1px solid var(--line);box-shadow:3px 3px 0 #000}
.info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.info{padding:11px 12px;min-width:0;position:relative;overflow:hidden}
.info:after{content:"";position:absolute;right:0;top:0;width:3px;height:100%;background:var(--tone,var(--pink))}
.info-label{font-size:8px;color:var(--muted);font-weight:900;letter-spacing:1.3px;text-transform:uppercase;margin-bottom:6px}
.info-value{font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.info-sub{font-size:8px;color:var(--muted);margin-top:4px}
.network-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.net-card{padding:13px}
.net-top{display:flex;justify-content:space-between;align-items:center;font-size:8px;color:var(--muted);font-weight:900;letter-spacing:1px}
.net-value{font-size:19px;font-weight:1000;letter-spacing:-.6px;margin:9px 0 3px}
.net-unit{font-size:8px;color:var(--muted)}
.net-bar{height:4px;background:#303030;margin-top:11px;overflow:hidden}
.net-bar i{display:block;height:100%;width:35%;background:var(--tone);animation:barFlow 2s linear infinite}
@keyframes barFlow{0%{transform:translateX(-110%)}100%{transform:translateX(300%)}}
.chart-panel{padding:14px}
.chart-legend{display:flex;gap:14px;font-size:8px;font-weight:900;color:var(--muted);margin-bottom:12px}
.legend-dot{display:inline-block;width:7px;height:7px;margin-right:5px;background:var(--pink)}
.legend-dot.cyan{background:var(--cyan)}
.chart-wrap{height:116px;position:relative}
canvas{width:100%;height:100%;display:block}
.chart-foot{display:flex;justify-content:space-between;margin-top:9px;padding-top:9px;border-top:1px solid var(--line);font-size:8px;color:var(--muted);font-weight:800}
.spec-list{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
.spec{padding:10px 0;border-bottom:1px solid #292929;min-width:0}
.spec small{display:block;color:var(--muted);font-size:8px;font-weight:900;letter-spacing:1px;margin-bottom:5px}
.spec strong{font-size:10px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.footer{margin-top:18px;border-top:2px solid var(--white);padding:12px 0 3px;display:flex;justify-content:space-between;gap:8px;font-size:8px;font-weight:900;letter-spacing:1px;color:var(--muted)}
.footer b{color:var(--pink)}
/* Intro / skeleton layer */
.loader{position:fixed;inset:0;z-index:20;background:#080808;display:flex;align-items:center;justify-content:center;padding:20px;transition:opacity .55s ease,visibility .55s ease}
.loader.done{opacity:0;visibility:hidden;pointer-events:none}
.loader-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:22px 22px}
.loader-box{width:100%;max-width:390px;position:relative;border:2px solid var(--white);padding:22px;background:#101010;box-shadow:7px 7px 0 var(--pink)}
.loader-brand{font-size:10px;font-weight:1000;letter-spacing:3px;color:var(--pink)}
.loader-title{font-size:26px;font-weight:1000;letter-spacing:-1px;margin:8px 0 5px}
.loader-desc{font-size:9px;color:var(--muted);letter-spacing:1px}
.spinner-stage{height:128px;display:flex;align-items:center;justify-content:center;position:relative}
.ring{position:absolute;border-radius:50%;border:2px solid transparent}
.ring.one{width:82px;height:82px;border-top-color:var(--pink);border-right-color:var(--pink);animation:spin 1.1s linear infinite}
.ring.two{width:104px;height:104px;border-bottom-color:var(--cyan);border-left-color:var(--cyan);animation:spinBack 1.7s linear infinite}
.ring.three{width:60px;height:60px;border:1px dashed var(--white);animation:spin 3s linear infinite}
.core{width:12px;height:12px;background:var(--lime);box-shadow:0 0 18px var(--lime);animation:corePulse .8s infinite alternate}
@keyframes spin{to{transform:rotate(360deg)}}@keyframes spinBack{to{transform:rotate(-360deg)}}@keyframes corePulse{to{transform:scale(.45);opacity:.45}}
.loader-status{display:flex;justify-content:space-between;font-size:8px;font-weight:1000;letter-spacing:1px;margin:4px 0 8px}
.loader-status span:last-child{color:var(--lime)}
.progress{height:9px;border:1px solid #555;background:#050505;padding:1px}
.progress-fill{height:100%;width:0;background:var(--pink);box-shadow:0 0 12px rgba(255,59,157,.7);transition:width .25s linear}
.loader-steps{margin-top:15px;display:grid;gap:7px}
.load-step{display:flex;align-items:center;justify-content:space-between;font-size:8px;font-weight:900;letter-spacing:1px;color:#686868}
.load-step.active{color:var(--white)}.load-step.ok{color:var(--lime)}
.load-step b{font-size:8px;color:inherit}
.skel{position:relative;overflow:hidden;background:#242424}
.skel:after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent);animation:shimmer 1.25s infinite}
@keyframes shimmer{100%{transform:translateX(100%)}}
.dashboard{opacity:0;transform:translateY(10px);transition:opacity .7s ease,transform .7s ease}
.dashboard.ready{opacity:1;transform:none}
.scanline{position:fixed;inset:0;z-index:10;pointer-events:none;opacity:.18;background:linear-gradient(transparent 50%,rgba(255,255,255,.06) 50%);background-size:100% 4px}
@media(max-width:360px){body{padding:10px}.metrics{gap:6px}.metric{padding:10px 4px}.gauge{width:66px;height:66px}.gauge-num{font-size:15px}.info-value{font-size:11px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}
</style>
</head>
<body>
<div class="scanline"></div>
<div class="loader" id="loader">
 <div class="loader-grid"></div>
 <div class="loader-box">
  <div class="loader-brand">ARAA // CORE SYSTEM</div>
  <div class="loader-title">SYSTEM BOOT</div>
  <div class="loader-desc">INITIALIZING PERFORMANCE INTERFACE</div>
  <div class="spinner-stage"><div class="ring one"></div><div class="ring two"></div><div class="ring three"></div><div class="core"></div></div>
  <div class="loader-status"><span id="load-status">INITIALIZING MODULES</span><span id="load-percent">00%</span></div>
  <div class="progress"><div class="progress-fill" id="progress-fill"></div></div>
  <div class="loader-steps">
   <div class="load-step active" id="step-1"><span>01 / CPU TELEMETRY</span><b>SCANNING</b></div>
   <div class="load-step" id="step-2"><span>02 / MEMORY ALLOCATION</span><b>WAITING</b></div>
   <div class="load-step" id="step-3"><span>03 / STORAGE & NETWORK</span><b>WAITING</b></div>
   <div class="load-step" id="step-4"><span>04 / INTERFACE RENDER</span><b>WAITING</b></div>
  </div>
 </div>
</div>

<main class="shell dashboard" id="dashboard">
 <div class="topline"><span><b>●</b> ARAA TECHNOLOGY</span><span>MONITOR / 001</span></div>
 <header class="brand">
  <div class="brand-kicker">SYSTEM PERFORMANCE UNIT // LIVE TELEMETRY</div>
  <h1>SERVER<br>MONITOR.</h1>
  <div class="brand-foot"><span>REAL-TIME DIAGNOSTIC PANEL</span><span class="live"><i></i> ONLINE</span></div>
 </header>

 <div class="section-head"><h2>01 / Performance</h2><span>RESOURCE UTILIZATION</span></div>
 <section class="metrics">
  <article class="metric" style="--accent:var(--pink)">
   <div class="gauge"><svg viewBox="0 0 76 76"><circle class="track" cx="38" cy="38" r="32"></circle><circle class="value" id="cpu-arc" cx="38" cy="38" r="32"></circle></svg><div class="gauge-center"><div class="gauge-num" id="cpu-val">0%</div><div class="gauge-unit">LOAD</div></div></div>
   <div class="metric-label">CPU CORE</div><div class="metric-state" id="cpu-state">ANALYZING</div>
  </article>
  <article class="metric" style="--accent:var(--cyan)">
   <div class="gauge"><svg viewBox="0 0 76 76"><circle class="track" cx="38" cy="38" r="32"></circle><circle class="value" id="ram-arc" cx="38" cy="38" r="32"></circle></svg><div class="gauge-center"><div class="gauge-num" id="ram-val">0%</div><div class="gauge-unit">USED</div></div></div>
   <div class="metric-label">MEMORY</div><div class="metric-state" id="ram-state">ANALYZING</div>
  </article>
  <article class="metric" style="--accent:var(--lime)">
   <div class="gauge"><svg viewBox="0 0 76 76"><circle class="track" cx="38" cy="38" r="32"></circle><circle class="value" id="disk-arc" cx="38" cy="38" r="32"></circle></svg><div class="gauge-center"><div class="gauge-num" id="disk-val">0%</div><div class="gauge-unit">USED</div></div></div>
   <div class="metric-label">STORAGE</div><div class="metric-state" id="disk-state">ANALYZING</div>
  </article>
 </section>

 <div class="section-head"><h2>02 / Network I/O</h2><span id="net-interface">INTERFACE: --</span></div>
 <section class="network-grid">
  <article class="panel net-card" style="--tone:var(--cyan)">
   <div class="net-top"><span>↓ DOWNLOAD</span><span>RX</span></div><div class="net-value" id="net-dl">--</div><div class="net-unit">CURRENT TRANSFER RATE</div><div class="net-bar"><i></i></div>
  </article>
  <article class="panel net-card" style="--tone:var(--pink)">
   <div class="net-top"><span>↑ UPLOAD</span><span>TX</span></div><div class="net-value" id="net-ul">--</div><div class="net-unit">CURRENT TRANSFER RATE</div><div class="net-bar"><i></i></div>
  </article>
 </section>

 <div class="section-head"><h2>03 / System Data</h2><span>HOST INFORMATION</span></div>
 <section class="info-grid">
  <article class="panel info" style="--tone:var(--pink)"><div class="info-label">Bot Uptime</div><div class="info-value" id="bot-uptime">--</div><div class="info-sub">PROCESS RUNTIME</div></article>
  <article class="panel info" style="--tone:var(--purple)"><div class="info-label">Server Uptime</div><div class="info-value" id="server-uptime">--</div><div class="info-sub">HOST RUNTIME</div></article>
  <article class="panel info" style="--tone:var(--cyan)"><div class="info-label">Operating System</div><div class="info-value" id="platform">--</div><div class="info-sub" id="architecture">--</div></article>
  <article class="panel info" style="--tone:var(--lime)"><div class="info-label">Node Runtime</div><div class="info-value" id="node-ver">--</div><div class="info-sub">JAVASCRIPT ENGINE</div></article>
  <article class="panel info" style="--tone:var(--pink)"><div class="info-label">CPU Model</div><div class="info-value" id="cpu-model">--</div><div class="info-sub" id="cpu-cores">--</div></article>
  <article class="panel info" style="--tone:var(--cyan)"><div class="info-label">Memory Used</div><div class="info-value" id="ram-used">--</div><div class="info-sub" id="ram-free">--</div></article>
 </section>

 <div class="section-head"><h2>04 / Usage History</h2><span>LAST 24 SAMPLES</span></div>
 <section class="panel chart-panel">
  <div class="chart-legend"><span><i class="legend-dot"></i>CPU LOAD</span><span><i class="legend-dot cyan"></i>RAM LOAD</span></div>
  <div class="chart-wrap"><canvas id="history-chart" width="700" height="230"></canvas></div>
  <div class="chart-foot"><span>OLDER SAMPLES</span><span>LIVE SNAPSHOT →</span></div>
 </section>

 <div class="section-head"><h2>05 / Storage Detail</h2><span>ROOT PARTITION</span></div>
 <section class="panel spec-list" style="padding:0 13px">
  <div class="spec"><small>DISK CAPACITY</small><strong id="disk-total">--</strong></div>
  <div class="spec"><small>DISK USED</small><strong id="disk-used">--</strong></div>
  <div class="spec"><small>DISK AVAILABLE</small><strong id="disk-free">--</strong></div>
  <div class="spec"><small>NETWORK RX TOTAL</small><strong id="rx-total">--</strong></div>
  <div class="spec"><small>NETWORK TX TOTAL</small><strong id="tx-total">--</strong></div>
  <div class="spec"><small>CPU THREADS</small><strong id="cpu-count">--</strong></div>
 </section>

 <footer class="footer"><span>ARAA <b>BRUTALITY</b> V2.0</span><span id="timestamp">-- WIB</span></footer>
</main>

<script>
(function(){
'use strict';
const DATA = ${safeData};
const S = DATA.stats;
const $ = id => document.getElementById(id);
const num = n => Math.max(0, Math.min(100, Number(n) || 0));
const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setText(id,value){const el=$(id);if(el)el.textContent=value==null?'N/A':String(value)}
function countUp(el,target,suffix){
 target=Number(target)||0;
 if(reduced){el.textContent=Math.round(target)+suffix;return}
 const duration=1050,start=performance.now();
 function frame(now){const p=Math.min(1,(now-start)/duration);const eased=1-Math.pow(1-p,3);el.textContent=Math.round(target*eased)+suffix;if(p<1)requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
}
function statusFor(v){return v>=90?'CRITICAL':v>=75?'HIGH LOAD':v>=50?'MODERATE':'NORMAL'}
function gauge(arcId,textId,stateId,value){
 const v=num(value),arc=$(arcId),text=$(textId),state=$(stateId);
 if(!arc||!text)return;
 const circumference=2*Math.PI*32;
 arc.style.strokeDasharray=String(circumference);
 arc.style.strokeDashoffset=String(circumference);
 requestAnimationFrame(()=>{arc.style.strokeDashoffset=String(circumference-(v/100)*circumference)});
 countUp(text,v,'%');
 if(state)state.textContent=statusFor(v);
}
function drawChart(){
 const canvas=$('history-chart');if(!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const rect=canvas.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);
 const width=Math.max(300,Math.floor(rect.width*dpr));const height=Math.max(100,Math.floor(rect.height*dpr));
 canvas.width=width;canvas.height=height;
 const pad=12,w=width-pad*2,h=height-pad*2;
 ctx.clearRect(0,0,width,height);
 ctx.strokeStyle='rgba(255,255,255,.10)';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){const y=pad+h*i/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(pad+w,y);ctx.stroke()}
 const cpu=DATA.cpuHist.length?DATA.cpuHist:[0],ram=DATA.ramHist.length?DATA.ramHist:[0];
 function plot(values,color,fill){
  const points=values.map((v,i)=>({x:pad+(values.length===1?w/2:i*w/(values.length-1)),y:pad+h-(num(v)/100)*h}));
  if(!points.length)return;
  ctx.beginPath();ctx.moveTo(points[0].x,pad+h);ctx.lineTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++){const prev=points[i-1],cur=points[i],mx=(prev.x+cur.x)/2;ctx.quadraticCurveTo(prev.x,prev.y,mx,(prev.y+cur.y)/2)}
  const last=points[points.length-1];ctx.lineTo(last.x,last.y);ctx.lineTo(last.x,pad+h);ctx.closePath();
  const gradient=ctx.createLinearGradient(0,pad,0,pad+h);gradient.addColorStop(0,fill);gradient.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gradient;ctx.fill();
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++){const prev=points[i-1],cur=points[i],mx=(prev.x+cur.x)/2;ctx.quadraticCurveTo(prev.x,prev.y,mx,(prev.y+cur.y)/2)}
  ctx.lineTo(last.x,last.y);ctx.strokeStyle=color;ctx.lineWidth=2.5*dpr;ctx.shadowColor=color;ctx.shadowBlur=7*dpr;ctx.stroke();ctx.shadowBlur=0;
  ctx.beginPath();ctx.arc(last.x,last.y,3*dpr,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
 }
 plot(ram,'#5ce1e6','rgba(92,225,230,.18)');
 plot(cpu,'#ff3b9d','rgba(255,59,157,.22)');
}
function populate(){
 setText('bot-uptime',S.uptimeBot);setText('server-uptime',S.serverUptime);
 setText('platform',S.platform);setText('architecture',S.architecture);
 setText('node-ver',S.nodeVersion);setText('cpu-model',S.cpuModel);
 setText('cpu-cores',S.cpuCores+' LOGICAL CORES');
 setText('ram-used',S.ramUsedStr);setText('ram-free',S.ramFreeStr);
 setText('net-interface','IFACE: '+S.networkInterface);
 setText('net-dl',S.networkRxRateStr+'/s');setText('net-ul',S.networkTxRateStr+'/s');
 setText('disk-total',S.diskTotalStr);setText('disk-used',S.diskUsedStr);setText('disk-free',S.diskFreeStr);
 setText('rx-total',S.networkRxStr);setText('tx-total',S.networkTxStr);
 setText('cpu-count',S.cpuCores+' THREADS');setText('timestamp',S.timestamp);
 gauge('cpu-arc','cpu-val','cpu-state',S.cpuLoadNum);
 gauge('ram-arc','ram-val','ram-state',S.ramPercentNum);
 gauge('disk-arc','disk-val','disk-state',S.diskPercentNum);
 drawChart();
}
function runBoot(){
 const steps=[
  {at:0,id:'step-1',status:'READING CPU TELEMETRY'},
  {at:25,id:'step-2',status:'ALLOCATING MEMORY DATA'},
  {at:50,id:'step-3',status:'SCANNING STORAGE & NETWORK'},
  {at:75,id:'step-4',status:'BUILDING INTERFACE'},
  {at:100,id:null,status:'SYSTEM READY'}
 ];
 const start=performance.now(),duration=reduced?50:2450;
 function frame(now){
  const p=Math.min(100,((now-start)/duration)*100);
  $('progress-fill').style.width=p+'%';$('load-percent').textContent=String(Math.floor(p)).padStart(2,'0')+'%';
  let current=steps[0];
  for(const step of steps){if(p>=step.at)current=step}
  $('load-status').textContent=current.status;
  steps.forEach((step,index)=>{
   const el=$(step.id);if(!el)return;
   const active=p>=step.at&&(index===steps.length-1||p<steps[index+1].at);
   el.classList.toggle('active',active);el.classList.toggle('ok',p>=steps[index+1]?.at||p>=100);
   el.lastElementChild.textContent=p>=steps[index+1]?.at||p>=100?'COMPLETE':active?'SCANNING':'WAITING';
  });
  if(p<100){requestAnimationFrame(frame);return}
  populate();
  $('dashboard').classList.add('ready');
  setTimeout(()=>$('loader').classList.add('done'),reduced?0:220);
 }
 requestAnimationFrame(frame);
}
runBoot();
window.addEventListener('resize',()=>{if($('dashboard').classList.contains('ready'))drawChart()});
})();
</script>
</body>
</html>`
}

async function sendRichMessage(sock, m, html) {
    const responseId = randomUUID()
    await sock.relayMessage(
        m.chat,
        {
            messageContextInfo: {
                deviceListMetadata: {},
                deviceListMetadataVersion: 2,
                botMetadata: { messageDisclaimerText: '', botResponseId: responseId }
            },
            botForwardedMessage: {
                message: {
                    richResponseMessage: {
                        messageType: 1,
                        submessages: [{ messageType: 2, messageText: 'ARAA SYSTEM MONITOR' }],
                        unifiedResponse: {
                            data: Buffer.from(JSON.stringify({
                                response_id: responseId,
                                sections: [{
                                    view_model: {
                                        primitive: {
                                            __typename: 'GenAIaeacdsnwHtmlPrimitive',
                                            payload: html,
                                            trusted_sources: []
                                        },
                                        __typename: 'GenAISingleLayoutViewModel'
                                    }
                                }]
                            })).toString('base64')
                        },
                        contextInfo: {
                            forwardingScore: 1,
                            isForwarded: true,
                            forwardedAiBotMessageInfo: { botJid: '0@bot' },
                            forwardOrigin: 4
                        }
                    }
                }
            }
        },
        { messageId: responseId }
    )
}

async function handler(m, { sock }) {
    startTracker()
    const startedAt = Date.now()
    try {
        if (typeof m.react === 'function') await m.react('⌬')

        const messageTime = m.messageTimestamp ? Number(m.messageTimestamp) * 1000 : startedAt
        const latency = Math.max(1, Date.now() - messageTime)

        const [cpuPercent] = await Promise.all([
            getCpuPercent(450)
        ])
        const memory = getMemoryStats()
        const disk = getDiskStats()
        const network = getNetworkStats()
        const cpus = os.cpus() || []
        const firstCpu = cpus[0] || {}
        const now = new Date()
        const timestamp = new Intl.DateTimeFormat('id-ID', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        }).format(now) + ' WIB'

        const stats = {
            ping: latency,
            platform: `${os.type()} ${os.release()}`,
            architecture: os.arch(),
            nodeVersion: process.version,
            uptimeBot: formatTime(process.uptime()),
            serverUptime: formatTime(os.uptime()),
            cpuModel: firstCpu.model || 'Unknown CPU',
            cpuCores: cpus.length,
            cpuLoadNum: round1(cpuPercent),
            ramPercentNum: round1(memory.percent),
            ramTotalStr: formatSize(memory.total),
            ramUsedStr: formatSize(memory.used),
            ramFreeStr: formatSize(memory.free),
            diskPercentNum: round1(disk.percent),
            diskTotalStr: disk.total ? formatSize(disk.total) : 'Unavailable',
            diskUsedStr: disk.total ? formatSize(disk.used) : 'Unavailable',
            diskFreeStr: disk.total ? formatSize(disk.free) : 'Unavailable',
            networkInterface: network.activeInterface,
            networkRxStr: formatSize(network.totalRx),
            networkTxStr: formatSize(network.totalTx),
            networkRxRateStr: formatSize(network.rxRate),
            networkTxRateStr: formatSize(network.txRate),
            timestamp
        }

        pushHistory(stats.cpuLoadNum, stats.ramPercentNum)
        const html = generateHTML(stats, [...cpuHistory], [...ramHistory])
        await sendRichMessage(sock, m, html)

        if (typeof m.react === 'function') await m.react('✓')
    } catch (error) {
        console.error('[pingui] Dashboard error:', error)
        if (typeof m.react === 'function') {
            try { await m.react('✕') } catch {}
        }
        if (typeof m.reply === 'function') {
            await m.reply('✕ *Gagal memuat dashboard sistem.*\\n' +
                `Detail: ${String(error.message || error).slice(0, 250)}`)
        }
    }
}

module.exports = { config: pluginConfig, handler }
handler.help = ['pingui', 'cekspeed']
handler.tags = ['main', 'rich']
handler.command = ['pingui']
