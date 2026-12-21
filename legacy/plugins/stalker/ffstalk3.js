// DAFZZ BOT
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'
import * as lib from '@napi-rs/canvas'
import fs from 'fs'
import path from 'path'

const feature = async ({ rbG, rbLib }) => {
  const SANS = '"FFSans", "FFMy", "FFSym", "Liberation Sans", "DejaVu Sans", Arial, sans-serif'
  const HEAD = '"FFHead", "FFSans", "FFMy", "FFSym", "Liberation Sans", "DejaVu Sans", Arial, sans-serif'
  const MONO = '"FFMono", "Liberation Mono", "DejaVu Sans Mono", monospace'
  const W = 1080, COLS = 5, TX0 = 40, TPITCH = 203, TW = 188, TH = 222, TY = 662, ROWH = 238

  const SLOT = { 211: 'HEAD', 208: 'MASK', 214: 'EYES', 203: 'TOP', 204: 'BOTTOM', 205: 'SHOES' }
  const SLOT_ORDER = ['211', '208', '214', '203', '204', '205']
  const slotLabel = (id) => SLOT[String(id).slice(0, 3)] || 'ITEM'
  const slotRank = (id) => { const i = SLOT_ORDER.indexOf(String(id).slice(0, 3)); return i < 0 ? 99 : i }
  const num = (n) => (n === null || n === undefined || n === '' ? '-' : Number(n).toLocaleString('id-ID'))
  const KIND = {
    cloth: { border: '#d98a2b', label: '#f0a53a' },
    weapon: { border: '#3a8fb8', label: '#55b8e8' },
    pet: { border: '#2faa94', label: '#3fd0a8' },
    char: { border: '#9a6ae0', label: '#b99cf2' }
  }
  const clean = (s) => String(s ?? '').replace(/[\u3164\u115F\u1160\u200B-\u200F\u2060\uFEFF\u00AD]/g, '').replace(/[ \t]{2,}/g, ' ').trim()
  const MON = { Januari: 'Jan', Februari: 'Feb', Maret: 'Mar', Mei: 'Mei', Juni: 'Jun', Juli: 'Jul', Agustus: 'Agu', September: 'Sep', Oktober: 'Okt', November: 'Nov', Desember: 'Des' }
  const shortDate = (s) => (s ? String(s).replace(/^[^,]+,\s*/, '').replace(/\b(Januari|Februari|Maret|Juni|Juli|Agustus|September|Oktober|November|Desember)\b/, (m) => MON[m]) : '-')
  const hex = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` }

  const TIERS = [
    [/grandmaster/i, 'grandmaster'], [/master/i, 'master'], [/elite/i, 'elite'], [/heroic/i, 'heroic'],
    [/diamond/i, 'diamond'], [/platinum/i, 'platinum'], [/gold/i, 'gold'], [/silver/i, 'silver'], [/bronze/i, 'bronze']
  ]
  const THEME = {
    grandmaster: { a: '#ff5a78', soft: '#ffc0cc' }, master: { a: '#f2c230', soft: '#ffe28a' }, elite: { a: '#ff8a3d', soft: '#ffc896' },
    heroic: { a: '#ff5a4a', soft: '#ffb3a8' }, diamond: { a: '#5ad0ff', soft: '#b8ecff' }, platinum: { a: '#6a8ff0', soft: '#c4d2ff' },
    gold: { a: '#f0c040', soft: '#ffe49a' }, silver: { a: '#b8c4d8', soft: '#e4eaf4' }, bronze: { a: '#c8824a', soft: '#f0c8a0' },
    none: { a: '#8a93b5', soft: '#c4cadf' }
  }
  const tierKey = (label) => { const s = String(label || ''); for (const [re, k] of TIERS) if (re.test(s)) return k; return 'none' }
  const isTop = (k) => k === 'heroic' || k === 'elite' || k === 'master' || k === 'grandmaster'

  const BR_STEPS = [
    [1000, 'Bronze I'], [1100, 'Bronze II'], [1200, 'Bronze III'],
    [1310, 'Silver I'], [1410, 'Silver II'], [1600, 'Silver III'],
    [1610, 'Gold I'], [1735, 'Gold II'], [1860, 'Gold III'], [1985, 'Gold IV'],
    [2110, 'Platinum I'], [2235, 'Platinum II'], [2360, 'Platinum III'], [2485, 'Platinum IV'], [2610, 'Platinum V'],
    [2760, 'Diamond I'], [2910, 'Diamond II'], [3060, 'Diamond III'], [3210, 'Diamond IV'], [3350, 'Diamond V'],
    [3500, 'Heroic']
  ]
  function brNext(points, tier) {
    const p = Number(points) || 0
    if (!BR_STEPS.some(([, n]) => n === tier)) return null
    for (let i = 0; i < BR_STEPS.length - 1; i++) if (p >= BR_STEPS[i][0] && p < BR_STEPS[i + 1][0]) return { name: BR_STEPS[i + 1][1], from: BR_STEPS[i][0], at: BR_STEPS[i + 1][0] }
    return null
  }

  function buildTiles(d) {
    const t = [], it = d.items || {}
    if (it.avatar) t.push({ kind: 'char', label: 'KARAKTER', id: it.avatar, key: 'char', sub: '#' + it.avatar })
    for (const id of [...(it.clothes || [])].sort((a, b) => slotRank(a) - slotRank(b))) t.push({ kind: 'cloth', label: slotLabel(id), id, key: 'item:' + id, sub: '#' + id })
    ;(it.weapons || []).forEach((id, i) => t.push({ kind: 'weapon', label: 'WEAPON ' + (i + 1), id, key: 'item:' + id, sub: '#' + id }))
    if (d.pet) t.push({ kind: 'pet', label: 'PET LV.' + d.pet.level, id: d.pet.skinId, key: 'pet', sub: d.pet.name })
    const total = Math.max(10, Math.ceil(t.length / COLS) * COLS)
    while (t.length < total) t.push({ kind: 'empty' })
    return t
  }
  function measure(d) {
    const rows = buildTiles(d).length / COLS
    const stats = process.env.FF_CARD_STATS === '0' ? 0 : 118
    return { W, H: TY + rows * ROWH - 16 + stats + 22 + 54 + 124 }
  }

  function rr(ctx, x, y, w, h, r) {
    const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r]
    ctx.beginPath()
    ctx.moveTo(x + tl, y); ctx.lineTo(x + w - tr, y); ctx.arcTo(x + w, y, x + w, y + tr, tr || 0.01)
    ctx.lineTo(x + w, y + h - br); ctx.arcTo(x + w, y + h, x + w - br, y + h, br || 0.01)
    ctx.lineTo(x + bl, y + h); ctx.arcTo(x, y + h, x, y + h - bl, bl || 0.01)
    ctx.lineTo(x, y + tl); ctx.arcTo(x, y, x + tl, y, tl || 0.01)
    ctx.closePath()
  }
  function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g }
  function setLS(ctx, px) { try { ctx.letterSpacing = px + 'px' } catch {   } }
  function txt(ctx, s, x, y, { size = 12, weight = 'normal', color = '#fff', align = 'left', style = '', font = SANS, ls = 0 } = {}) {
    ctx.font = `${style} ${weight} ${size}px ${font}`.trim(); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'
    setLS(ctx, ls); ctx.fillText(s, x, y); setLS(ctx, 0)
  }
  function tw(ctx, s, size, weight = 'normal', font = SANS, ls = 0) { ctx.font = `${weight} ${size}px ${font}`; setLS(ctx, ls); const w = ctx.measureText(s).width; setLS(ctx, 0); return w }
  function ellipsize(ctx, s, maxW) {
    const a = Array.from(String(s))
    if (ctx.measureText(a.join('')).width <= maxW) return a.join('')
    while (a.length > 1 && ctx.measureText(a.join('') + '…').width > maxW) a.pop()
    return a.join('') + '…'
  }
  function cover(ctx, img, x, y, w, h) {
    const ar = img.width / img.height, br = w / h
    let sw = img.width, sh = img.height, sx = 0, sy = 0
    if (ar > br) { sw = img.height * br; sx = (img.width - sw) / 2 } else { sh = img.width / br; sy = (img.height - sh) / 2 }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
  }
  function contain(ctx, img, x, y, w, h) {
    const k = Math.min(w / img.width, h / img.height), dw = img.width * k, dh = img.height * k
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  }
  function star(ctx, cx, cy, r, color) {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; const px = cx + rad * Math.cos(a), py = cy + rad * Math.sin(a); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py) }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill()
  }
  function poly(ctx, pts, fillStyle, stroke, lw = 1) {
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath()
    if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill() } if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke() }
  }

  const ICON = {
    heart(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); ctx.beginPath(); ctx.moveTo(6, 11); ctx.bezierCurveTo(-3, 5, 1, -2, 6, 3); ctx.bezierCurveTo(11, -2, 15, 5, 6, 11); ctx.fillStyle = '#ee4a5e'; ctx.fill(); ctx.restore() },
    calendar(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); rr(ctx, 0, 1, 12, 11, 2); ctx.fillStyle = '#f2f2f2'; ctx.fill(); rr(ctx, 0, 1, 12, 4, [2, 2, 0, 0]); ctx.fillStyle = '#e04040'; ctx.fill(); ctx.fillStyle = '#7a8a9a'; for (let i = 0; i < 3; i++) ctx.fillRect(2 + i * 3.4, 7, 2, 2); ctx.restore() },
    globe(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); ctx.beginPath(); ctx.arc(6, 6.5, 5.5, 0, 7); ctx.fillStyle = '#2a86c8'; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = '#bfe4ff'; ctx.stroke(); ctx.beginPath(); ctx.ellipse(6, 6.5, 2.4, 5.5, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.5, 6.5); ctx.lineTo(11.5, 6.5); ctx.stroke(); ctx.restore() },
    coin(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); ctx.beginPath(); ctx.arc(6, 6.5, 5.5, 0, 7); ctx.fillStyle = '#f2c230'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#a8760a'; ctx.stroke(); txt(ctx, '$', 6, 10, { size: 8, weight: 'bold', color: '#8a5a00', align: 'center' }); ctx.restore() },
    star(ctx, x, y) { star(ctx, x + 7, y + 8, 7.5, '#f2c230') },
    bag(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(1.25, 1.25); rr(ctx, 0, 2, 13, 12, 3); ctx.fillStyle = '#e0602a'; ctx.fill(); rr(ctx, 3, 0, 7, 4, 2); ctx.lineWidth = 1.4; ctx.strokeStyle = '#e0602a'; ctx.stroke(); rr(ctx, 3, 8, 7, 4, 1.5); ctx.fillStyle = '#f08a4a'; ctx.fill(); ctx.restore() },
    bolt(ctx, x, y, c) { poly(ctx, [[x + 8, y], [x, y + 9], [x + 6, y + 9], [x + 3, y + 17], [x + 13, y + 7], [x + 7, y + 7]], c) },
    shield(ctx, x, y, c) { poly(ctx, [[x, y + 1], [x + 15, y + 1], [x + 15, y + 10], [x + 7.5, y + 17], [x, y + 10]], c) }
  }
  function chip(ctx, x, y, { text, color, fill: fillColor, border, icon, mono = false }) {
    const f = mono ? MONO : SANS, wt = mono ? 'bold' : 'normal', size = mono ? 14 : 14.5
    const w = Math.ceil(tw(ctx, text, size, wt, f)) + 22 + (icon ? 22 : 0)
    rr(ctx, x, y, w, 30, 7); ctx.fillStyle = fillColor; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = border; ctx.stroke()
    let tx = x + 11; if (icon) { ICON[icon](ctx, x + 9, y + 7); tx += 22 }
    txt(ctx, text, tx, y + 20.5, { size, weight: wt, color, font: f })
    return x + w + 10
  }

  const CREST = {
    heroic: { wing: ['#ff7a68', '#d42a22', '#7a0c14'], ws: '#ffb0a0', plate: ['#ff8a78', '#a81420'], ps: '#4a0508', gem: '#fff0ec', gs: '#e03a30', star: '#ff6a5a' },
    elite: { wing: ['#ff9a50', '#e04a1c', '#8a1a0c'], ws: '#ffc890', plate: ['#ffb070', '#b8340c'], ps: '#5a1806', gem: '#fff2e0', gs: '#f0642a', star: '#ff9a3a' },
    gold: { wing: ['#ffb040', '#f0602a', '#a02010'], ws: '#ffd080', plate: ['#ffd36a', '#b8700c'], ps: '#6a3e06', gem: '#fff4dc', gs: '#e8892b', star: '#ffd23a' },
    grandmaster: { wing: ['#ff7a98', '#d4224a', '#7a0c24'], ws: '#ffb0c0', plate: ['#ff8aa8', '#a81438'], ps: '#4a0518', gem: '#fff0f4', gs: '#e03a5a', star: '#ff6a8a' }
  }
  function crest(ctx, cx, cy, kind, k) {
    const c = CREST[kind === 'master' ? 'gold' : kind]; ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k)
    ctx.shadowColor = hex(c.star, 0.5); ctx.shadowBlur = 14
    poly(ctx, [[-27, -4], [-21, -30], [-13, -15], [-6, -38], [0, -20], [6, -38], [13, -15], [21, -30], [27, -4], [18, 8], [-18, 8]], lin(ctx, 0, -38, 0, 8, [[0, c.wing[0]], [0.6, c.wing[1]], [1, c.wing[2]]]), c.ws, 1)
    ctx.shadowBlur = 0
    poly(ctx, [[-22, -8], [22, -8], [22, 14], [0, 30], [-22, 14]], lin(ctx, 0, -8, 0, 30, [[0, c.plate[0]], [1, c.plate[1]]]), c.ps, 1.5)
    poly(ctx, [[0, -5], [10, 6], [0, 18], [-10, 6]], c.gem, c.gs, 1.5)
    ;[[-31, 12], [-18, 27], [0, 33], [18, 27], [31, 12]].forEach(([sx, sy]) => star(ctx, sx, sy, 5, c.star)); ctx.restore()
  }
  function gem(ctx, cx, cy, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.shadowColor = 'rgba(90,208,255,0.6)'; ctx.shadowBlur = 16
    poly(ctx, [[-16, -26], [16, -26], [32, -6], [0, 32], [-32, -6]], lin(ctx, 0, -26, 0, 32, [[0, '#d8f6ff'], [0.45, '#5ad0ff'], [1, '#1b5fa8']]), '#dff6ff', 2)
    ctx.shadowBlur = 0; ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ;[[[-32, -6], [32, -6]], [[-16, -26], [-8, -6]], [[16, -26], [8, -6]], [[-8, -6], [0, 32]], [[8, -6], [0, 32]], [[-16, -26], [0, -6]], [[16, -26], [0, -6]]].forEach(([p, q]) => { ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke() })
    ;[[-30, 18], [30, 18]].forEach(([sx, sy]) => star(ctx, sx, sy, 5, '#9fe4ff')); ctx.restore()
  }
  function shield(ctx, cx, cy, color, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k)
    poly(ctx, [[-26, -26], [26, -26], [30, 8], [0, 34], [-30, 8]], lin(ctx, 0, -26, 0, 34, [[0, color], [1, '#101a3a']]), '#c8d8ff', 2.5)
    poly(ctx, [[-19, -19], [19, -19], [22, 5], [0, 25], [-22, 5]], '#16224a')
    for (let i = 0; i < 3; i++) { const y = -10 + i * 8; ctx.beginPath(); ctx.moveTo(-11, y); ctx.lineTo(0, y + 8); ctx.lineTo(11, y); ctx.lineWidth = 3.4; ctx.strokeStyle = '#eef4ff'; ctx.lineCap = 'round'; ctx.stroke() }
    ctx.restore()
  }
  function emblem(ctx, cx, cy, tier, img) {
    if (img) { contain(ctx, img, cx - 58, cy - 64, 116, 128); return }
    const k = tierKey(tier)
    if (k === 'heroic' || k === 'elite' || k === 'master' || k === 'grandmaster') crest(ctx, cx, cy, k, 1.7)
    else if (k === 'diamond') gem(ctx, cx, cy, 1.7)
    else if (k !== 'none') shield(ctx, cx, cy, (THEME[k] || THEME.none).a, 1.7)
  }
  function primeBadge(ctx, cx, cy, level, img) {
    if (img) { contain(ctx, img, cx - 28, cy - 30, 56, 56); return }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1.25, 1.25)
    poly(ctx, [[-22, -4], [-9, -9], [-9, 6]], '#c9ccd6', '#7a7f90'); poly(ctx, [[22, -4], [9, -9], [9, 6]], '#c9ccd6', '#7a7f90')
    poly(ctx, [[-11, -6], [-8, -18], [-3, -10], [0, -21], [3, -10], [8, -18], [11, -6]], '#ffd24a', '#8a5a00')
    rr(ctx, -11, -8, 22, 22, 6); ctx.fillStyle = lin(ctx, 0, -8, 0, 14, [[0, '#ffe08a'], [1, '#e0a020']]); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a4a00'; ctx.stroke()
    txt(ctx, String(level), 0, 9, { size: 15, weight: 'bold', color: '#3a2000', align: 'center' })
    ctx.restore()
  }

  function barColor(ctx, sx, sy, sw, scale, fallback) {
    try {
      const dt = ctx.getImageData(Math.round(sx * scale), Math.round(sy * scale), Math.max(1, Math.round(sw * scale)), 1).data
      let best = null, bs = -1
      for (let i = 0; i < dt.length; i += 16) { const mx = Math.max(dt[i], dt[i + 1], dt[i + 2]), mn = Math.min(dt[i], dt[i + 1], dt[i + 2]); if (mx - mn > bs) { bs = mx - mn; best = [dt[i], dt[i + 1], dt[i + 2]] } }
      return best && bs > 45 ? `rgb(${best.join(',')})` : fallback
    } catch { return fallback }
  }
  function drawTile(ctx, t, x, y, imgs, scale) {
    if (t.kind === 'empty') {
      rr(ctx, x, y, TW, TH, 14); ctx.fillStyle = '#0d0f20'; ctx.fill(); ctx.setLineDash([5, 5]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.stroke(); ctx.setLineDash([])
      txt(ctx, '+', x + TW / 2, y + TH / 2 + 6, { size: 38, color: '#272b45', align: 'center' })
      txt(ctx, 'KOSONG', x + TW / 2, y + TH / 2 + 28, { size: 11, weight: 'bold', color: '#2c314c', align: 'center', ls: 1 })
      return
    }
    const k = KIND[t.kind]
    ctx.save(); ctx.shadowColor = hex(k.border, 0.55); ctx.shadowBlur = 10; rr(ctx, x, y, TW, TH, 14); ctx.fillStyle = '#14151f'; ctx.fill(); ctx.restore()
    rr(ctx, x, y, TW, TH, 14); ctx.lineWidth = 1.8; ctx.strokeStyle = k.border; ctx.stroke()
    rr(ctx, x + 13, y + 10, TW - 26, 25, 6); ctx.fillStyle = '#0d1021'; ctx.fill()
    txt(ctx, t.label, x + TW / 2, y + 28, { size: 13, weight: '700', color: k.label, align: 'center', font: HEAD, ls: 1.2 })

    const S = 138, ix = x + (TW - S) / 2, iy = y + 42
    ctx.save(); rr(ctx, ix, iy, S, S, 5); ctx.clip()
    ctx.fillStyle = lin(ctx, ix, iy, ix, iy + S, [[0, '#241430'], [1, '#0b0d1c']]); ctx.fillRect(ix, iy, S, S)
    const img = imgs && imgs[t.key]
    if (img) cover(ctx, img, ix, iy, S, S); else txt(ctx, '◈', ix + S / 2, iy + S / 2 + 14, { size: 46, color: 'rgba(255,255,255,0.12)', align: 'center' })
    ctx.restore()
    const bc = img ? barColor(ctx, ix, iy + S - 6, S, scale, k.border) : k.border
    ctx.fillStyle = bc; ctx.fillRect(ix, iy + S - 4, S, 4)
    poly(ctx, [[ix, iy], [ix + 13, iy], [ix, iy + 13]], '#14151f')
    rr(ctx, x + 13, y + 188, TW - 26, 26, 6); ctx.fillStyle = '#1a1d31'; ctx.fill()
    ctx.font = `bold 11px ${MONO}`
    txt(ctx, ellipsize(ctx, t.sub || '', TW - 40), x + TW / 2, y + 205.5, { size: 11, weight: 'bold', color: '#aab0c8', align: 'center', font: MONO })
  }

  function seeded(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) }
  function texture(ctx, Wd, Hd, accent) {
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.018)'
    for (let i = -Hd; i < Wd; i += 8) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + Hd, Hd); ctx.stroke() }
    const g = ctx.createRadialGradient(Wd / 2, 140, 10, Wd / 2, 140, 720); g.addColorStop(0, hex(accent, 0.11)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd)
    const v = ctx.createRadialGradient(Wd / 2, Hd / 2, Wd * 0.45, Wd / 2, Hd / 2, Hd * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.38)'); ctx.fillStyle = v; ctx.fillRect(0, 0, Wd, Hd)
    const r = seeded(11); for (let i = 0; i < 12000; i++) { ctx.fillStyle = `rgba(255,255,255,${(r() * 0.04).toFixed(3)})`; ctx.fillRect(r() * Wd, r() * Hd, 1, 1) }
  }

  function drawCard(ctx, d, imgs, Wd, Hd, opts = {}) {
    const scale = opts.scale || 1; imgs = imgs || {}
    const BRAND = opts.brand || process.env.FF_BRAND || 'DAFZZ BOT'
    if (!d.br) d.br = {}
    if (!d.cs) d.cs = {}
    if (!d.br.tier && d.br.points != null) d.br.tier = getBrRankingInfo(d.br.points).tier
    if (!d.cs.tier && (d.cs.points != null || d.cs.code != null)) d.cs.tier = getCsRankingInfo(d.cs.code, d.cs.points).tier
    const brKey = tierKey(d.br.tier), csKey = tierKey(d.cs.tier)
    const TB = THEME[brKey] || THEME.none, TC = THEME[csKey] || THEME.none
    const nick = clean(d.nickname) || '-', bioRaw = clean(String(d.signature || '').replace(/\r/g, '').replace(/\s*\n+\s*/g, '  '))

    ctx.fillStyle = '#080a13'; ctx.fillRect(0, 0, Wd, Hd)
    ctx.fillStyle = lin(ctx, 0, 0, 0, Hd, [[0, '#15131a'], [0.18, '#0f1020'], [0.5, '#0b0c1b'], [1, '#080912']]); ctx.fillRect(0, 0, Wd, Hd)
    texture(ctx, Wd, Hd, TB.a)

    ctx.save(); rr(ctx, 40, 36, 1000, 240, 28); ctx.clip()
    if (imgs.banner) cover(ctx, imgs.banner, 40, 36, 1000, 240)
    else { ctx.fillStyle = '#17181f'; ctx.fillRect(40, 36, 1000, 240) }
    ctx.restore()
    rr(ctx, 40, 36, 1000, 240, 28); ctx.lineWidth = 1.2; ctx.strokeStyle = hex(TB.a, 0.55); ctx.stroke()

    ctx.save(); ctx.shadowColor = hex(TB.a, 0.55); ctx.shadowBlur = 20; rr(ctx, 62, 172, 164, 164, 18); ctx.fillStyle = '#0b0d16'; ctx.fill(); ctx.restore()
    ctx.save(); rr(ctx, 72, 182, 144, 144, 8); ctx.clip()
    ctx.fillStyle = lin(ctx, 72, 182, 216, 326, [[0, '#3b2a78'], [1, '#13204a']]); ctx.fillRect(72, 182, 144, 144)
    if (imgs.avatar) cover(ctx, imgs.avatar, 72, 182, 144, 144)
    else txt(ctx, Array.from(nick)[0], 144, 270, { size: 80, weight: '700', color: 'rgba(255,255,255,0.35)', align: 'center', font: HEAD })
    ctx.restore()
    rr(ctx, 62, 172, 164, 164, 18); ctx.lineWidth = 3.5; ctx.strokeStyle = TB.a; ctx.stroke()
    rr(ctx, 84, 326, 120, 5, 2.5); ctx.fillStyle = lin(ctx, 84, 0, 204, 0, [[0, '#e040b0'], [1, '#f08a40']]); ctx.fill()
    rr(ctx, 108, 321, 72, 27, 13.5); ctx.fillStyle = lin(ctx, 0, 321, 0, 348, [[0, '#f5a838'], [1, '#c27010']]); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#ffd890'; ctx.stroke()
    txt(ctx, `Lv. ${d.level}`, 144, 340, { size: 16, weight: '700', color: '#fff', align: 'center', font: HEAD })
    if (d.prime != null) primeBadge(ctx, 80, 190, d.prime, imgs.prime)

    let ns = 40; while (tw(ctx, nick, ns, '700', HEAD, 0.4) > 700 && ns > 18) ns -= 2
    txt(ctx, ellipsize(ctx, nick, 700), 248, 226, { size: ns, weight: '700', color: '#fff', font: HEAD, ls: 0.4 })
    if (imgs.title && imgs.title.width && imgs.title.height) {
      const asp = imgs.title.width / imgs.title.height
      let ih = 64, iw = ih * asp
      if (iw > 340) { iw = 340; ih = iw / asp }
      const padX = 14, padY = 10, pw = Math.round(iw + padX * 2), ph = Math.round(ih + padY * 2), px = 248, py = Math.round(226 - ns * 0.8 - 8 - ph)
      ctx.save()
      rr(ctx, px, py, pw, ph, 12); ctx.fillStyle = '#06070d'; ctx.fill()
      ctx.save(); rr(ctx, px, py, pw, ph, 12); ctx.clip()
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
      ctx.globalCompositeOperation = 'screen'
      ctx.drawImage(imgs.title, px + padX, py + padY, Math.round(iw), Math.round(ih))
      ctx.restore()
      rr(ctx, px, py, pw, ph, 12); ctx.lineWidth = 1.2; ctx.strokeStyle = hex(TB.a, 0.55); ctx.stroke()
      ctx.restore()
    }
    let cx = chip(ctx, 248, 240, { text: `UID: ${d.uid}`, color: '#4aa8e8', fill: '#16284a', border: '#27497a', mono: true })
    chip(ctx, cx, 240, { text: `${d.server} (${d.region})`, color: '#cfdcee', fill: '#14223a', border: '#24456c', icon: 'globe' })
    cx = chip(ctx, 248, 282, { text: `${num(d.liked)} Likes`, color: '#e27585', fill: '#3a1218', border: '#6c2430', icon: 'heart' })
    if (d.daysActive != null) cx = chip(ctx, cx, 282, { text: `${num(d.daysActive)} Hari`, color: '#3fc0a0', fill: '#0f2c28', border: '#1f5a50', icon: 'calendar' })
    if (opts.showPrice && d.estimatedPrice != null) chip(ctx, cx, 282, { text: `Rp ${num(d.estimatedPrice)}`, color: '#d8c860', fill: '#1e2e1c', border: '#3b5a2a', icon: 'coin' })
    else if (d.prime != null) chip(ctx, cx, 282, { text: `Prime ${d.prime}`, color: '#d8c860', fill: '#1e2e1c', border: '#3b5a2a', icon: 'star' })

    rr(ctx, 40, 388, 1000, 53, 10); ctx.fillStyle = '#11162b'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#1d2a4c'; ctx.stroke()
    rr(ctx, 40, 398, 3.5, 33, 1.75); ctx.fillStyle = TB.a; ctx.fill()
    txt(ctx, '❝', 62, 422, { size: 22, weight: 'bold', color: '#e8892b' })
    ctx.font = `italic 17px ${SANS}`
    txt(ctx, ellipsize(ctx, bioRaw || '(bio kosong)', 900), 90, 420, { size: 17, color: '#9aa3c7', style: 'italic' })

    const rank = (x, w, T, label, tier, line, icon, next) => {
      const y = 460
      rr(ctx, x, y, w, 144, 14); ctx.fillStyle = lin(ctx, x, y, x + w, y + 144, [[0, hex(T.a, 0.17)], [0.55, '#12122a'], [1, '#0f1024']]); ctx.fill()
      rr(ctx, x, y, w, 144, 14); ctx.lineWidth = 1.4; ctx.strokeStyle = hex(T.a, 0.7); ctx.stroke()
      emblem(ctx, x + 80, y + 74, tier, icon)
      const tx = (icon || tierKey(tier) !== 'none') ? x + 168 : x + 30
      txt(ctx, label, tx, y + 36, { size: 13, weight: '700', color: T.a, font: HEAD, ls: 2 })
      ctx.font = `700 36px ${HEAD}`
      txt(ctx, ellipsize(ctx, tier, w - (tx - x) - 22), tx, y + 79, { size: 36, weight: '700', color: '#fff', font: HEAD, ls: 0.4 })
      txt(ctx, line, tx, y + 107, { size: 20, weight: '600', color: T.soft, font: HEAD, ls: 0.3 })
      if (next) {
        const bx = x + 168, bw = w - 168 - 28, by = y + 130, p = Math.max(0, Math.min(1, (next.points - next.from) / (next.at - next.from)))
        ctx.font = `600 13px ${HEAD}`
        txt(ctx, ellipsize(ctx, `${num(next.at - next.points)} poin lagi ke ${next.name}`, bw), bx, y + 125, { size: 13, weight: '600', color: '#8d96b8', font: HEAD, ls: 0.3 })
        rr(ctx, bx, by, bw, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill()
        rr(ctx, bx, by, Math.max(8, bw * p), 6, 3); ctx.fillStyle = lin(ctx, bx, 0, bx + bw, 0, [[0, hex(T.a, 0.55)], [1, T.a]]); ctx.fill()
      }
    }
    const next = d.br.next || brNext(d.br.points, d.br.tier)
    rank(40, 490, TB, 'BATTLE ROYALE (BR)', d.br.tier, `${num(d.br.points)} Points`, imgs.br, next ? { ...next, points: Number(d.br.points) || 0 } : null)
    const csStars = process.env.FF_CS_STARS !== '0' && !isTop(csKey) && csKey !== 'none'
    rank(549, 491, TC, 'CLASH SQUAD (CS)', d.cs.tier, csKey === 'none' ? '-' : `${num(d.cs.points)} ${csStars ? 'Stars' : 'Points'}`, imgs.cs, null)

    ICON.bag(ctx, 42, 606)
    txt(ctx, 'EQUIPPED VAULT', 68, 627, { size: 23, weight: '700', color: '#fff', font: HEAD, ls: 1.6 })
    const t1 = tw(ctx, 'EQUIPPED VAULT', 23, '700', HEAD, 1.6)
    txt(ctx, '& BUNDLE SHOWCASE', 68 + t1 + 10, 627, { size: 23, weight: '700', color: TB.a, font: HEAD, ls: 1.6 })
    txt(ctx, 'Equipped Outfit Pieces, Weapon Skins & Companion', 42, 649, { size: 14, color: '#5d6586' })

    const tiles = buildTiles(d)
    tiles.forEach((t, i) => drawTile(ctx, t, TX0 + (i % COLS) * TPITCH, TY + Math.floor(i / COLS) * ROWH, imgs, scale))
    let y = TY + (tiles.length / COLS) * ROWH - 16

    if (process.env.FF_CARD_STATS !== '0') {
      y += 26
      rr(ctx, 40, y, 1000, 92, 14); ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.stroke()
      const cells = [
        ['EXP', num(d.exp)],
        ['DIBUAT', shortDate(d.createdAt)],
        ['LOGIN TERAKHIR', shortDate(d.lastLogin)],
        ['ELITE PASS', `${d.elitePass ? 'Aktif' : 'Tidak aktif'} · ${num(d.badges)} badge`]
      ]
      const cw = 1000 / cells.length
      cells.forEach(([k, v], i) => {
        const x0 = 40 + i * cw
        if (i) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x0, y + 18, 1, 56) }
        txt(ctx, k, x0 + 24, y + 36, { size: 12, weight: '700', color: TB.a, font: HEAD, ls: 2 })
        ctx.font = `600 20px ${HEAD}`
        txt(ctx, ellipsize(ctx, v, cw - 44), x0 + 24, y + 66, { size: 20, weight: '600', color: '#e4e8f8', font: HEAD, ls: 0.2 })
      })
      y += 92
    }

    y += 22
    rr(ctx, 40, y, 1000, 54, 12); ctx.fillStyle = '#0e1224'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#1d2a4c'; ctx.stroke()
    ICON.shield(ctx, 60, y + 18, TB.a)
    const gt = d.guild ? `GUILD: ${d.guild.name} · Lv ${d.guild.level} · ${d.guild.members}/${d.guild.capacity}` : 'GUILD: Tidak Ada Guild'
    ctx.font = `700 18px ${HEAD}`
    txt(ctx, ellipsize(ctx, gt, 560), 86, y + 34, { size: 18, weight: '700', color: '#e4e8f8', font: HEAD, ls: 0.6 })
    const right = [d.credit != null ? `Credit Score: ${d.credit}/100` : null, d.version || null].filter(Boolean).join(' • ')
    if (right) txt(ctx, right, 1018, y + 33, { size: 16, color: '#9aa3c7', align: 'right' })
    const gb = `Generated by ${BRAND} • Free Fire Profile Showcase`; const gw = tw(ctx, gb, 14, 'normal', SANS)
    ICON.bolt(ctx, W / 2 - gw / 2 - 20, y + 74, '#f2c230'); txt(ctx, gb, W / 2 - gw / 2 + 4, y + 87, { size: 14, color: '#4f5878' })
  }

  const SITE = (process.env.FF_API || 'https://adenpedia.my.id/update01').replace(/\/+$/, '')
  const ITEM_DEFAULT = SITE + '/images/avatar/{id}.png'
  const BANNER_DEFAULT = 'https://www.adenpedia.my.id/update01/banner/avatar/{id}.png'
  const PRIME_DEFAULT = SITE + '/prime{level}.png'
  const BR_ICON_DEFAULT = SITE + '/images/avatar/br-{name}.png'

  const fill = (base, vars) => (base ? base.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? encodeURIComponent(vars[k]) : m)) : null)
  const iconUrl = (id, base) => fill(base, { id })

  const BR_RANK_MAP = [
    [1000, 'br-bronze1.png', 'Bronze I'], [1100, 'br-bronze2.png', 'Bronze II'], [1200, 'br-bronze3.png', 'Bronze III'],
    [1310, 'br-silver1.png', 'Silver I'], [1410, 'br-silver2.png', 'Silver II'], [1600, 'br-silver3.png', 'Silver III'],
    [1610, 'br-gold1.png', 'Gold I'], [1735, 'br-gold2.png', 'Gold II'], [1860, 'br-gold3.png', 'Gold III'], [1985, 'br-gold4.png', 'Gold IV'],
    [2110, 'br-platinum1.png', 'Platinum I'], [2235, 'br-platinum2.png', 'Platinum II'], [2360, 'br-platinum3.png', 'Platinum III'], [2485, 'br-platinum4.png', 'Platinum IV'], [2610, 'br-platinum5.png', 'Platinum V'],
    [2760, 'br-diamond1.png', 'Diamond I'], [2910, 'br-diamond2.png', 'Diamond II'], [3060, 'br-diamond3.png', 'Diamond III'], [3210, 'br-diamond4.png', 'Diamond IV'], [3350, 'br-diamond5.png', 'Diamond V'],
    [3500, 'br-heroic1.png', 'Heroic I'], [4100, 'br-heroic2.png', 'Heroic II'], [4300, 'br-heroic3.png', 'Heroic III'], [4900, 'br-heroic4.png', 'Heroic IV'], [5500, 'br-heroic5.png', 'Heroic V'],
    [6300, 'br-master1.png', 'Master I'], [7100, 'br-master2.png', 'Master II'], [8000, 'br-master3.png', 'Master III'], [9000, 'br-master4.png', 'Master IV'], [10000, 'br-master5.png', 'Master V']
  ]
  function getBrRankingInfo(points) {
    const p = Number(points) || 0
    let best = BR_RANK_MAP[0]
    for (const step of BR_RANK_MAP) { if (p >= step[0]) best = step; else break }
    return { image: best[1], tier: best[2] }
  }
  function getCsRankingInfo(csRank, points) {
    const p = Number(points) || 0
    const r = Number(csRank) || 0
    if (r >= 320 && r <= 325) return { image: 'br-heroic1.png', tier: 'Heroic', star: p, label: 'Heroic' }
    if (r >= 326 && r <= 330) return { image: 'br-master1.png', tier: 'Master', star: p, label: 'Master' }
    if (p < 3) return { image: 'Bronze1.png', tier: 'Bronze I', star: p, label: 'Bronze' }
    if (p < 6) return { image: 'Bronze2.png', tier: 'Bronze II', star: p - 2, label: 'Bronze' }
    if (p < 9) return { image: 'Bronze3.png', tier: 'Bronze III', star: p - 5, label: 'Bronze' }
    if (p < 13) return { image: 'Silver1.png', tier: 'Silver I', star: p - 8, label: 'Silver' }
    if (p < 17) return { image: 'Silver2.png', tier: 'Silver II', star: p - 12, label: 'Silver' }
    if (p < 21) return { image: 'Silver3.png', tier: 'Silver III', star: p - 16, label: 'Silver' }
    if (p < 25) return { image: 'Gold1.png', tier: 'Gold I', star: p - 20, label: 'Gold' }
    if (p < 29) return { image: 'Gold2.png', tier: 'Gold II', star: p - 24, label: 'Gold' }
    if (p < 33) return { image: 'Gold3.png', tier: 'Gold III', star: p - 28, label: 'Gold' }
    if (p < 37) return { image: 'Gold4.png', tier: 'Gold IV', star: p - 32, label: 'Gold' }
    if (p < 42) return { image: 'Platinum1.png', tier: 'Platinum I', star: p - 36, label: 'Platinum' }
    if (p < 47) return { image: 'Platinum2.png', tier: 'Platinum II', star: p - 41, label: 'Platinum' }
    if (p < 52) return { image: 'Platinum3.png', tier: 'Platinum III', star: p - 46, label: 'Platinum' }
    if (p < 57) return { image: 'Platinum4.png', tier: 'Platinum IV', star: p - 51, label: 'Platinum' }
    if (p < 62) return { image: 'Platinum5.png', tier: 'Platinum V', star: p - 56, label: 'Platinum' }
    if (p < 67) return { image: 'Diamond1.png', tier: 'Diamond I', star: p - 61, label: 'Diamond' }
    if (p < 72) return { image: 'Diamond2.png', tier: 'Diamond II', star: p - 66, label: 'Diamond' }
    if (p < 77) return { image: 'Diamond3.png', tier: 'Diamond III', star: p - 71, label: 'Diamond' }
    if (p < 82) return { image: 'Diamond4.png', tier: 'Diamond IV', star: p - 76, label: 'Diamond' }
    if (p < 87) return { image: 'Diamond5.png', tier: 'Diamond V', star: p - 81, label: 'Diamond' }
    if (p < 114) return { image: 'br-heroic1.png', tier: 'Heroic', star: p - 86, label: 'Heroic' }
    if (p < 140) return { image: 'Heroic2.png', tier: 'Elite Heroic', star: p - 113, label: 'Heroic' }
    if (p < 190) return { image: 'br-master1.png', tier: 'Master', star: p - 139, label: 'Master' }
    return { image: 'Master2.png', tier: 'Elite Master', star: p - 189, label: 'Master' }
  }

  const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5 }
  function rankName(label) {
    const str = String(label || '').trim()
    if (!str) return null
    const m = /^(bronze|silver|gold|platinum|diamond|heroic|master|grandmaster)(?:\s+(I{1,3}|IV|V|[1-5]))?$/i.exec(str)
    if (!m) return null
    const tier = m[1].toLowerCase()
    let sub = 1
    if (m[2]) { const up = m[2].toUpperCase(); sub = ROMAN[up] || parseInt(up, 10) || 1 }
    return tier + sub
  }

  const RANK_CACHE = new Map()
  function brIconName(br) {
    if (!br) return null
    if (br.icon) return String(br.icon).replace(/\.png$/i, '')
    if (br.image) return String(br.image).replace(/\.png$/i, '')
    const c = Number(br.code)
    if (c >= 321 && c <= 325) return 'heroic' + (c - 320)
    if (c >= 326 && c <= 330) return 'master' + (c - 325)
    if (br.tier) { const rn = rankName(br.tier); if (rn) return rn }
    if (br.points != null) return getBrRankingInfo(br.points).image.replace(/^br-/, '').replace(/\.png$/i, '')
    return null
  }
  function csIconName(cs) {
    if (!cs) return null
    if (cs.icon) return String(cs.icon).replace(/\.png$/i, '')
    if (cs.image) return String(cs.image).replace(/\.png$/i, '')
    if (cs.points != null || cs.code != null) {
      const info = getCsRankingInfo(cs.code, cs.points)
      if (info && info.image) return info.image.replace(/\.png$/i, '')
    }
    if (cs.tier) {
      const rn = rankName(cs.tier)
      if (rn) return /^(heroic|master|grandmaster)/i.test(rn) ? 'br-' + rn : rn.charAt(0).toUpperCase() + rn.slice(1)
    }
    return null
  }

  async function loadImages(d) {
    const E = process.env, ICON_ = E.FF_ICON_URL || ITEM_DEFAULT
    const AVATAR = E.FF_AVATAR_URL || ICON_, CLOTH = E.FF_CLOTH_URL || ICON_, WEAPON = E.FF_WEAPON_URL || ICON_, PET = E.FF_PET_URL || ICON_
    const PRIME = E.FF_PRIME_URL || PRIME_DEFAULT, BR = E.FF_BR_ICON_URL || BR_ICON_DEFAULT
    const CS = E.FF_CS_ICON_URL || (SITE + '/images/avatar/{name}.png')
    const TSUN_ICON = E.FF_BANNER_FALLBACK_URL || 'https://raw.githubusercontent.com/TSun-FreeFire/TSun-FF-Avatar-And-Banners/refs/heads/main/icons/{id}.png'
    const jobs = {}
    if (d.items?.headPic) jobs.avatar = iconUrl(d.items.headPic, AVATAR)
    if (d.items?.avatar) jobs.char = iconUrl(d.items.avatar, CLOTH)
    for (const id of (d.items?.clothes || [])) jobs['item:' + id] = iconUrl(id, CLOTH)
    for (const id of (d.items?.weapons || [])) jobs['item:' + id] = iconUrl(id, WEAPON)
    if (d.pet?.skinId) jobs.pet = iconUrl(d.pet.skinId, PET)
    if (d.prime != null) jobs.prime = fill(PRIME, { level: d.prime })
    const brName = brIconName(d.br)
    if (brName) jobs.br = fill(BR, { name: brName.replace(/^br-/, '').replace(/\.png$/i, '') })
    const csName = csIconName(d.cs)
    if (csName) {
      const cleanCs = csName.replace(/\.png$/i, '')
      const csTpl = cleanCs.startsWith('br-') ? (SITE + '/images/avatar/{name}.png') : CS
      jobs.cs = fill(csTpl, { name: cleanCs, code: d.cs?.code })
    }
    for (const k of Object.keys(jobs)) if (!jobs[k] || /\{\w+\}/.test(jobs[k])) delete jobs[k]
    const headers = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', Referer: E.FF_ICON_REFERER || 'https://adenpedia.my.id/' }
    const out = {}

    const bannerTask = (async () => {
      const TSUN_BANNER = E.FF_BANNER_FALLBACK_URL || 'https://raw.githubusercontent.com/TSun-FreeFire/TSun-FF-Avatar-And-Banners/refs/heads/main/icons/{id}.png'
      const DEFAULT_BANNER_ID = E.FF_DEFAULT_BANNER_ID || '900000014'
      const tryBanner = async (id) => {
        const urls = [...new Set([E.FF_BANNER_URL, BANNER_DEFAULT, SITE + '/images/banner/{id}.png', SITE + '/images/avatar/{id}.png', SITE + '/{id}.png', TSUN_BANNER].filter(Boolean).map((u) => iconUrl(id, u)))]
        for (const url of urls) {
          try {
            const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
            if (res.ok) { out.banner = await lib.loadImage(Buffer.from(await res.arrayBuffer())); return true }
          } catch {   }
        }
        return false
      }
      if (d.items?.banner) { if (await tryBanner(d.items.banner)) return }
      if (String(d.items?.banner) !== DEFAULT_BANNER_ID) await tryBanner(DEFAULT_BANNER_ID)
    })()

    const getImg = async (k, url) => {
      if ((k === 'br' || k === 'cs') && RANK_CACHE.has(url)) return RANK_CACHE.get(url)
      for (let i = 0; i < 3; i++) {
        try {
          const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) })
          if (res.ok) {
            const im = await lib.loadImage(Buffer.from(await res.arrayBuffer()))
            if (k === 'br' || k === 'cs') RANK_CACHE.set(url, im)
            return im
          }
          if (res.status === 404) break
        } catch {   }
        await new Promise((r) => setTimeout(r, 400 * (i + 1)))
      }
      if (k === 'br' || k === 'cs') {
        const fileName = url.split('/').pop().replace(/\?.*$/, '')
        const candidates = []
        if (k === 'br') {
          if (fileName.startsWith('br-')) candidates.push(SITE + '/images/avatar/' + fileName.slice(3).charAt(0).toUpperCase() + fileName.slice(4))
        } else if (!fileName.startsWith('br-')) {
          candidates.push(SITE + '/images/avatar/br-' + fileName.toLowerCase())
          if (/^heroic/i.test(fileName)) candidates.push(SITE + '/images/avatar/br-heroic1.png', SITE + '/images/avatar/Heroic2.png', SITE + '/images/avatar/Heroic.png')
          else if (/^master/i.test(fileName)) candidates.push(SITE + '/images/avatar/br-master1.png', SITE + '/images/avatar/Master2.png', SITE + '/images/avatar/Master.png')
        }
        for (const fb of candidates) {
          if (fb === url) continue
          try {
            const res = await fetch(fb, { headers, signal: AbortSignal.timeout(8000) })
            if (res.ok) { const im = await lib.loadImage(Buffer.from(await res.arrayBuffer())); RANK_CACHE.set(url, im); return im }
          } catch {   }
        }
      }
      if (/^(item:|avatar|char|pet)/.test(k)) {
        const m = /(\d{6,10})\.png(?:\?.*)?$/.exec(url)
        if (m) {
          for (const fb of [SITE + '/' + m[1] + '.png', fill(TSUN_ICON, { id: m[1] })]) {
            try {
              const res = await fetch(fb, { headers, signal: AbortSignal.timeout(10000) })
              if (res.ok) return await lib.loadImage(Buffer.from(await res.arrayBuffer()))
            } catch {   }
          }
        }
      }
      return null
    }
    await Promise.all([bannerTask, ...Object.entries(jobs).map(async ([k, url]) => {
      const img = await getImg(k, url)
      if (img) out[k] = img
    })])
    return out
  }

  let fontsDone = false
  function registerFonts() {
    const dirs = [process.env.FF_FONT_DIR, path.join(process.cwd(), 'lib', 'assets', 'fonts'), path.join(process.cwd(), 'media', 'fonts')].filter(Boolean)
    const dir = dirs.find((p) => { try { return fs.existsSync(p) } catch { return false } })
    if (!dir) return
    const has = (f) => fs.existsSync(path.join(dir, f))
    const list = [['LiberationSans-Regular.ttf', 'FFSans'], ['LiberationSans-Bold.ttf', 'FFSans'], ['LiberationSans-Italic.ttf', 'FFSans'], ['LiberationMono-Bold.ttf', 'FFMono'],
      ['DejaVuSans.ttf', 'FFSym'], ['DejaVuSans-Bold.ttf', 'FFSym'], ['NotoSansMyanmar-Regular.woff', 'FFMy'], ['NotoSansMyanmar-Bold.woff', 'FFMy'], ['Rajdhani-SemiBold.woff', 'FFHead'], ['Rajdhani-Bold.woff', 'FFHead']]
    if (!has('LiberationSans-Regular.ttf')) list.push(['Inter-Regular.ttf', 'FFSans'], ['Inter-Bold.ttf', 'FFSans'])
    if (!has('Rajdhani-Bold.woff') && !has('Rajdhani-SemiBold.woff')) list.push(['Inter-SemiBold.ttf', 'FFHead'], ['Inter-Bold.ttf', 'FFHead'])
    for (const [f, a] of list) {
      const p = path.join(dir, f)
      if (!fs.existsSync(p)) continue
      try { lib.GlobalFonts.registerFromPath(p, a) } catch (e) { console.error('[FFSTALK3] gagal memuat font', f, e.message) }
    }
  }

  function trimImage(img) {
    try {
      const c = lib.createCanvas(img.width, img.height), cx = c.getContext('2d')
      cx.drawImage(img, 0, 0)
      const { data, width, height } = cx.getImageData(0, 0, img.width, img.height)
      let x0 = width, y0 = height, x1 = -1, y1 = -1
      for (let y = Math.round(height * 0.06); y < Math.round(height * 0.90); y++) for (let x = Math.round(width * 0.06); x < Math.round(width * 0.94); x++) {
        const i = (y * width + x) * 4
        if (data[i + 3] > 24 && Math.max(data[i], data[i + 1], data[i + 2]) > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
      }
      if (x1 < 0) return img
      x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(width - 1, x1 + 8); y1 = Math.min(height - 1, y1 + 8)
      const w = x1 - x0 + 1, h = y1 - y0 + 1
      if (w >= width - 2 && h >= height - 2) return img
      const o = lib.createCanvas(w, h); o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h)
      return o
    } catch { return img }
  }

  function normalizeData(raw) {
    if (!raw) return {}
    if (raw.items && raw.br && raw.cs) return raw
    const b = raw.basicInfo || raw
    const c = raw.clanBasicInfo || raw.clanInfo || raw.guild || {}
    const p = raw.petInfo || raw.pet || {}
    const s = raw.socialInfo || {}
    const cr = raw.creditScoreInfo || {}
    const prof = raw.profileInfo || {}

    const brRank = getBrRankingInfo(b.rankingPoints || b.rankPoints || 0)
    const csRank = getCsRankingInfo(b.csRank, b.csRankingPoints || b.csPoints || 0)

    const clothes = []
    if (Array.isArray(b.clothes)) clothes.push(...b.clothes)
    else if (Array.isArray(raw.clothes)) clothes.push(...raw.clothes)
    else if (Array.isArray(prof.clothes)) clothes.push(...prof.clothes)

    const weapons = []
    if (Array.isArray(b.weaponSkinShows)) weapons.push(...b.weaponSkinShows)
    else if (Array.isArray(raw.weaponSkinShows)) weapons.push(...raw.weaponSkinShows)
    else if (Array.isArray(b.weapons)) weapons.push(...b.weapons)

    const monNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
    const fmtDate = (ts) => {
      if (!ts) return null
      const n = Number(ts)
      if (!n) return String(ts)
      const dt = new Date(n < 1e11 ? n * 1000 : n)
      return `${dt.getDate()} ${monNames[dt.getMonth()]} ${dt.getFullYear()}`
    }
    const daysActive = b.createAt ? Math.max(0, Math.floor((Date.now() - (Number(b.createAt) < 1e11 ? Number(b.createAt) * 1000 : Number(b.createAt))) / 86400000)) : null
    const credit = cr.creditScore ?? b.creditScore ?? b.credit

    return {
      uid: String(b.accountId || b.uid || ''),
      nickname: b.nickname || '-',
      level: Number(b.level) || 1,
      exp: b.exp != null ? Number(b.exp) : null,
      region: b.region || 'ID',
      server: b.region || 'ID',
      liked: Number(b.liked) || 0,
      signature: s.signature || b.signature || '',
      prime: b.primeInfo?.primeLevel != null ? Number(b.primeInfo.primeLevel) : (b.prime != null ? Number(b.prime) : null),
      credit: credit != null ? Number(credit) : null,
      version: b.releaseVersion || b.version || null,
      createdAt: fmtDate(b.createAt || b.createdAt),
      lastLogin: fmtDate(b.lastLoginAt || b.lastLogin),
      daysActive,
      elitePass: Boolean(b.hasElitePass ?? b.elitePass),
      badges: Number(b.badgeCnt ?? b.badges ?? 0),
      estimatedPrice: raw.estimatedPrice || null,
      br: { tier: brRank.tier, points: Number(b.rankingPoints || b.rankPoints || 0), code: Number(b.rank || b.brRank || 0), image: brRank.image },
      cs: { tier: csRank.tier, points: Number(b.csRankingPoints || b.csPoints || 0), code: Number(b.csRank || 0), image: csRank.image, star: csRank.star },
      guild: (c.clanId || c.name || c.clanName) ? {
        name: c.clanName || c.name || '-',
        level: Number(c.clanLevel || c.level || 1),
        members: Number(c.memberNum || c.members || 1),
        capacity: Number(c.capacity || 50)
      } : null,
      pet: (p.id || p.skinId) ? { id: p.id, name: p.name || 'Pet', level: Number(p.level || 1), skinId: p.skinId || p.id } : null,
      items: {
        headPic: b.headPic || null,
        avatar: b.avatar || prof.avatarId || b.headPic || null,
        clothes,
        weapons,
        banner: b.bannerId || null,
        title: b.title || null
      }
    }
  }

  async function renderCard(d) {
    if (!fontsDone) { registerFonts(); fontsDone = true }
    if (d && (d.basicInfo || (!d.items && (d.accountId || d.uid)))) d = normalizeData(d)
    const scale = Number(process.env.FF_CARD_SCALE) || 1
    const { W: Wd, H: Hd } = measure(d)
    const imgs = await loadImages(d)
    if (imgs.title) imgs.title = trimImage(imgs.title)
    const canvas = lib.createCanvas(Math.round(Wd * scale), Math.round(Hd * scale))
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    drawCard(ctx, d, imgs, Wd, Hd, { scale, showPrice: process.env.FF_CARD_PRICE === '1' })
    return canvas.toBuffer('image/png')
  }

  async function fetchAccount(uid) {
    const res = await fetch(`${SITE}/info.php?uid=${encodeURIComponent(uid)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', Accept: 'application/json, text/javascript, */*; q=0.01' },
      signal: AbortSignal.timeout(15000)
    })
    if (!res.ok) throw new Error(`Gagal mengambil data akun (HTTP ${res.status})`)
    const raw = await res.json().catch(() => null)
    if (!raw?.basicInfo?.accountId) throw new Error('Akun Free Fire tidak ditemukan atau UID salah')
    return raw
  }

  const react = (sock, m, text) => sock.sendMessage(m.chat, { react: { text, key: m.key } }).catch(() => null)

  let handler = async (m, { sock, text, reply, prefix, command }) => {
    const P = prefix || '.'
    const uid = String(text || m.quoted?.text || '').replace(/[^0-9]/g, '')
    if (!uid) return reply(`*FREE FIRE CARD*\n\nFormat: ${P}${command} <uid>\nContoh: ${P}${command} 123456789`)

    await react(sock, m, '⏳')
    try {
      const raw = await fetchAccount(uid)
      const image = await renderCard(raw)
      const n = normalizeData(raw)
      await sock.sendMessage(m.chat, { image, caption: `Free Fire Showcase\n${n.nickname} • Lv ${n.level} • ${n.br.tier || '-'}` }, { quoted: m })
      await react(sock, m, '✅')
    } catch (e) {
      console.error('[FFSTALK3 ERROR]', e)
      await react(sock, m, '❌')
      reply(`❌ Gagal membuat kartu untuk UID ${uid}: ${e?.message || e}`)
    }
  }

  handler.command = ['ffstalk3']
  handler.help = ['ffstalk3 <uid>']
  handler.tags = ['stalker']
  handler.limit = true

  handler.native = true
  return handler
}

rbRegister("stalker/ffstalk3", feature)

let handler = (m, ctx) => rbRun("stalker/ffstalk3", m, ctx)

handler.command = ['ffstalk3']
handler.help = ['ffstalk3 <uid>']
handler.tags = ['stalker']
handler.limit = true

export default handler
