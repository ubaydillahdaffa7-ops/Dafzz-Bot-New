import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import config from '../config.js'
import db, { markDirty } from '../lib/database.js'

const require = createRequire(import.meta.url)
const { AIRich } = require('../legacy/lib/MessageBuilder.js')
const { resolveAnyLidToJid, decodeAndNormalize, resolveFromSock } = require('../legacy/lib/ext/src/lib/dinomd-lid.e4.js')
const prefix = () => config.prefix[0] || '.'
const store = () => {
  const s = db.data.settings.streak ||= { duo: {}, groups: {} }
  s.duo ||= {}; s.groups ||= {}
  return s
}
const num = jid => String(jid || '').split('@')[0].replace(/\D/g, '')
const day = tz => new Intl.DateTimeFormat('en-CA', { timeZone: tz === 'WITA' ? 'Asia/Makassar' : 'Asia/Jakarta', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date())
const prevDay = key => { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate()-1); return d.toISOString().slice(0,10) }
const nextDay = key => { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+1); return d.toISOString().slice(0,10) }
const save = () => markDirty()
const mentionList = m => {
  const found = new Set()
  const add = value => {
    if (Array.isArray(value)) for (const item of value) add(item)
    else if (typeof value === 'string' && value.includes('@')) found.add(value)
  }
  add(m.mentionedJid)
  const visit = (value, depth=0) => {
    if (!value || typeof value !== 'object' || depth>8) return
    if (value.contextInfo?.mentionedJid) add(value.contextInfo.mentionedJid)
    for (const [key, child] of Object.entries(value)) {
      if (key === 'contextInfo') continue
      if (child && typeof child === 'object') visit(child,depth+1)
    }
  }
  visit(m.raw?.message)
  // Fallback for clients that retain @number in text but omit contextInfo.
  for (const match of String(m.text||'').matchAll(/@([0-9]{5,16})/g)) found.add(match[1]+'@s.whatsapp.net')
  return [...found]
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

function advance(r, today) {
  if (r.score == null) r.score = (Number(r.streak) || 0) * 100
  r.totalMessages = (r.totalMessages || 0) + 1
  if (r.lastActive === today) return false
  if (!r.lastActive) r.streak = 1
  else if (r.lastActive === prevDay(today)) r.streak = (r.streak || 0) + 1
  else { r.brokenAt ||= nextDay(r.lastActive); r.previousStreak = r.streak || 0; r.streak = 1 }
  r.lastActive = today
  r.score = (Number(r.score) || 0) + 100
  r.best = Math.max(r.best || 0, r.streak || 0)
  r.history ||= []
  if (!r.history.includes(today)) r.history.push(today)
  r.history = r.history.slice(-30)
  return true
}

function cardHtml(r, names, photos, today, group) {
  const bg = r.backgroundPath && fs.existsSync(r.backgroundPath) ? 'data:image/jpeg;base64,' + fs.readFileSync(r.backgroundPath).toString('base64') : ''
  const cardStyle = bg ? ' style="background-image:linear-gradient(#17151dcc,#17151dcc),url(' + bg + ');background-size:cover;background-position:center"' : ''
  const days = []
  const base = new Date(today + 'T12:00:00Z')
  for (let i=6;i>=0;i--) {
    const d=new Date(base); d.setUTCDate(d.getUTCDate()-i)
    const key=d.toISOString().slice(0,10)
    const label=new Intl.DateTimeFormat('id-ID',{weekday:'short',timeZone:'UTC'}).format(d)
    const done=(r.history||[]).includes(key)
    days.push('<div class="day"><b>'+esc(label)+'</b><span class="'+(done?'on':'')+'"></span></div>')
  }
  const profile=names.map((name,i)=>'<div class="person"><img src="'+esc(photos[i]||'')+'" onerror="this.style.opacity=.12"><b>'+esc(name)+'</b><small>PENGGUNA</small></div>'); const people=group?'<div class="group-profile"><img src="'+esc(photos[0]||'')+'" onerror="this.style.opacity=.12"><b>'+esc(names[0]||'Grup WhatsApp')+'</b><small>GRUP</small></div><div class="flame">'+(r.streak||0)+'<small>HARI</small></div>':(profile[0]||'')+'<div class="flame">'+(r.streak||0)+'<small>HARI</small></div>'+(profile[1]||'')
  const activeMembers=group?(r.members||[]).filter(j=>r.activity?.[j]===today).length:((r.lastActive===today)?1:0)
  const activitySummary=group?(activeMembers+'/'+(r.members||[]).length+' anggota aktif hari ini'):(r.lastActive===today?'Aktivitas hari ini sudah tercatat.':'Menunggu aktivitas hari ini.')
  const score=Math.max(Number(r.score)||0,(Number(r.streak)||0)*100)
  const html='<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>Streak DAFZZ</title><style>'+
  '*{box-sizing:border-box}body{margin:0;padding:14px;background:#08090e;color:#f5f5f7;font-family:Arial,system-ui,sans-serif}.card{max-width:560px;margin:auto;border:1px solid #55545d;border-radius:22px;overflow:hidden;background:linear-gradient(145deg,#29272d,#111116 65%,#292333);box-shadow:0 18px 50px #0009;animation:cardIn .75s cubic-bezier(.2,.8,.2,1) both}.head{margin:14px;padding:14px 16px;border:1px solid #77727e;border-radius:16px;background:linear-gradient(110deg,#37343c,#17161c);display:flex;justify-content:space-between;align-items:center}.brand{font-size:22px;font-weight:900;letter-spacing:1px}.muted{font-size:11px;color:#aaa6b1;margin-top:4px}.date{font-size:10px;color:#d3ced8;border:1px solid #6b6670;padding:7px 9px;border-radius:20px}.people{margin:12px 14px;padding:18px 10px;border:1px solid #706a76;border-radius:18px;background:linear-gradient(120deg,#3c3942,#1c1a20);display:grid;grid-template-columns:1fr 72px 1fr;align-items:center;gap:5px}.people.group-view{grid-template-columns:1fr;justify-items:center;text-align:center}.group-profile{text-align:center;min-width:0}.group-profile img{width:104px;height:104px;max-width:100%;border-radius:50%;object-fit:cover;border:3px solid #eee;background:#29252d}.group-profile b{display:block;margin-top:8px;font-size:14px;overflow-wrap:anywhere;color:'+esc(r.nameColor||'#f5f5f7')+'}.group-profile small{font-size:9px;color:#aaa}.person{text-align:center;min-width:0}.person img{width:88px;height:88px;max-width:100%;border-radius:50%;object-fit:cover;border:3px solid #eee;background:#29252d}.person b{display:block;margin-top:8px;font-size:13px;overflow-wrap:anywhere;color:'+esc(r.nameColor||'#f5f5f7')+'}.person small{font-size:9px;color:#aaa}.flame{text-align:center;font-size:32px;font-weight:900;color:#ff9d42;animation:flamePulse 1.8s ease-in-out infinite;text-shadow:0 0 12px #ff8a2a88}.flame small{display:block;font-size:9px;letter-spacing:1px;color:#ddd}.calendar{margin:12px 14px;padding:13px;border:1px solid #66616d;border-radius:16px;background:#1c1a21}.week{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.day{text-align:center;font-size:10px;color:#ccc}.day span{display:block;width:28px;height:28px;margin:9px auto 0;border-radius:50%;background:#494650;border:1px solid #6c6871}.day span.on{background:linear-gradient(145deg,#ffb34e,#ed6b24);border-color:#ffc16b;box-shadow:0 0 12px #ff9d4288;animation:dayPop .45s ease both}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 14px}.stat{padding:12px 6px;text-align:center;border:1px solid #66616d;border-radius:13px;background:#242129;animation:statIn .55s ease both}.stat:nth-child(2){animation-delay:.08s}.stat:nth-child(3){animation-delay:.16s}.stat:nth-child(4){animation-delay:.24s}.stat small{display:block;color:#aaa;font-size:10px}.stat b{display:block;margin-top:6px;font-size:20px}.status{margin:0 14px 12px;padding:10px;border-left:3px solid #ff9d42;background:#ffffff09;font-size:11px;color:#ddd}.note{margin:12px 14px 15px;padding:12px;border:1px solid #615c67;border-radius:12px;text-align:center;color:#d4d0d8;font-size:11px;line-height:1.6}.foot{text-align:center;padding:0 12px 15px;color:#817d87;font-size:9px;letter-spacing:1.2px}@keyframes cardIn{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes flamePulse{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.1);filter:brightness(1.3)}}@keyframes dayPop{from{transform:scale(.55);opacity:.4}to{transform:scale(1);opacity:1}}@keyframes statIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}@media(max-width:390px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.person img{width:68px;height:68px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}</style></head><body><main class="card"'+cardStyle+'><header class="head"><div><div class="brand">STREAK</div><div class="muted">'+(group?'STREAK GRUP':'STREAK DUO')+'</div></div><div class="date">SEJAK '+esc(r.startedAt||today)+'</div></header><section class="people'+(group?' group-view':'')+'">'+people+'</section><section class="calendar"><div class="week">'+days.join('')+'</div></section><section class="stats"><div class="stat"><small>Skor</small><b>'+score.toLocaleString('id-ID')+'</b></div><div class="stat"><small>Rekor</small><b>'+(r.best||r.streak||0)+' hari</b></div><div class="stat"><small>Total pesan</small><b>'+(r.totalMessages||0)+'</b></div><div class="stat"><small>Sisa pulih</small><b>'+Math.max(0,3-(r.recoveries||0))+'x</b></div></section><div class="status">'+esc(activitySummary)+'</div><div class="note">'+(group?'Seluruh anggota wajib aktif setiap hari.':'Kirim pesan setiap hari ke akun bot agar streak bertambah.')+'</div><footer class="foot">DAFZZ BOT — STREAK SYSTEM</footer></main></body></html>'
  return html
}

async function normalizeProfileJid(sock,jid) {
  if (!jid) return ''
  let normalized = String(jid)
  if (normalized.endsWith('@lid')) {
    try { normalized = await resolveFromSock(normalized,sock) || normalized } catch {}
    if (normalized.endsWith('@lid')) {
      const mapped = resolveAnyLidToJid(normalized)
      // Never turn an unresolved LID into a fabricated phone JID.
      if (!mapped || mapped.endsWith('@lid')) return normalized
      normalized = mapped
    }
  }
  return decodeAndNormalize(normalized) || normalized
}

async function profileImageData(sock,jid) {
  jid = await normalizeProfileJid(sock,jid)
  if (!jid) return ''
  try {
    const getDirect = sock.profilePictureUrlDirect || sock.profilePictureUrl
    const url = await getDirect(jid,'image')
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      const response = await fetch(url,{signal:AbortSignal.timeout(12000)})
      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer())
        const type = response.headers.get('content-type') || 'image/jpeg'
        if (buffer.length && type.startsWith('image/')) return 'data:'+type+';base64,'+buffer.toString('base64')
      }
    }
  } catch {}
  return ''
}

async function sendCard(sock,m,r,group) {
  const today=day(r.timezone||'WIB')
  let names, photos=[]
  if(group) {
    names=[r.groupName||'Grup WhatsApp']
    photos=[await profileImageData(sock,m.chat)]
  } else {
    const chatJid = await normalizeProfileJid(sock,m.chat)
    const selfJid = await normalizeProfileJid(sock,sock.user?.id)
    let friendJid = await normalizeProfileJid(sock,r.userJid||chatJid)
    // Migrate old records: previous builds stored m.sender, which is the bot's
    // own JID for messages sent from the linked account.
    if ((!friendJid || friendJid===selfJid) && chatJid && chatJid!==selfJid) {
      friendJid=chatJid
      r.userJid=chatJid
      save()
    }
    const ownerNumber = String(config.owner?.[0] || '').replace(/\D/g,'')
    const ownerJid = await normalizeProfileJid(sock,r.ownerJid||selfJid||(ownerNumber ? ownerNumber+'@s.whatsapp.net' : ''))
    const peerContact=sock.store?.contacts?.[friendJid]||{}
    const peerName=peerContact.name||peerContact.notify||peerContact.verifiedName||(!m.fromMe?m.pushName:'')||num(friendJid)
    names=[r.displayName||peerName,r.ownerDisplayName||sock.user?.name||num(ownerJid)||'Pengguna 2']
    photos=await Promise.all([profileImageData(sock,friendJid),profileImageData(sock,ownerJid)])
  }
  if(!group && r.photoPath && fs.existsSync(r.photoPath)) photos[1]='data:image/jpeg;base64,'+fs.readFileSync(r.photoPath).toString('base64')
  const html=cardHtml(r,names,photos,today,group)
  const rich=new AIRich(sock).addSection(AIRich.newLayout('Single',{__typename:'GenAIaeacdsnwHtmlPrimitive',payload:html,trusted_sources:[]}))
  return rich.send(m.chat,{quoted:m})
}

const help = () => [
'╭┈┈⬡「 STREAK HELP 」',
'┃ .streak — mulai Streak Duo dengan bot',
'┃ .streak wib / wita — pilih zona waktu',
'┃ .streak group — buat Streak Grup',
'┃ .streak invite @tag — undang anggota grup',
'┃ .streak terima group — terima undangan grup',
'┃ .streak pulihkan — pulihkan Streak Duo',
'┃ .streak pulihkan group — pulihkan Streak Grup',
'┃ .streak nama <nama> — ubah nama akun kamu sendiri di kartu',
'┃ .streak foto — ganti foto profil kartu',
'┃ .streak bg — ganti latar kartu',
'┃ .streak latar-nama cyan — warna nama',
'┃ .cekstreak — tampilkan kartu HTML',
'╰┈┈┈┈┈┈┈┈⬡'
].join('\n')

async function runStreak(ctx) {
  const m=ctx.m, sock=ctx.sock, user=num(m.isGroup ? m.sender : m.chat), args=ctx.args||[], rawSub=(args[0]||'').toLowerCase(), sub=rawSub==='groub'?'group':rawSub
  const s=store()
  const replyStreak = (value) => m.reply(value + '\n\n╭┈┈⬡「 ᴘᴀɴᴅᴜᴀɴ 」\n┃ Ketik .streak help untuk semua perintah.\n╰┈┈┈┈┈┈┈┈⬡')
  if(sub==='help') return replyStreak(help())
  if(sub==='group') {
    if(!m.isGroup) return replyStreak('Streak Grup hanya dapat dibuat di grup WhatsApp.')
    if(!ctx.isAdmin && !ctx.isOwner) return replyStreak('Hanya admin grup atau owner bot yang dapat memulai Streak Grup.')
    const actorJid=await normalizeProfileJid(sock,m.sender)
    const meta=await sock.groupMetadata(m.chat).catch(()=>null)
    let r=s.groups[m.chat]
    if(!r) {
      r=s.groups[m.chat]={members:[],pending:[],activity:{},streak:0,score:0,totalMessages:0,recoveries:0,timezone:'WIB',startedAt:day('WIB'),memberNames:{},owner:actorJid}
    } else if(!r.owner) {
      // One-time migration for older records that predate immutable group ownership.
      r.owner=actorJid
    }
    r.members ||= []
    r.pending ||= []
    r.activity ||= {}
    r.memberNames ||= {}
    const botJid=await normalizeProfileJid(sock,sock.user?.id)
    const participants=(meta?.participants||[]).map(p=>p.id||p.jid).filter(Boolean)
    const allMembers=[]
    for(const rawJid of participants) {
      const jid=await normalizeProfileJid(sock,rawJid)
      if(jid && jid!==botJid && !allMembers.includes(jid)) allMembers.push(jid)
    }
    if(actorJid && !allMembers.includes(actorJid)) allMembers.push(actorJid)
    r.members=allMembers
    r.groupName=meta?.subject||r.groupName||'Grup WhatsApp'
    for(const jid of r.members) {
      const contact=sock.store?.contacts?.[jid]||{}
      r.memberNames[jid]=r.memberNames[jid]||contact.name||contact.notify||(jid===actorJid?(m.pushName||user):num(jid))
    }
    save()
    return replyStreak('╭┈┈⬡「 STREAK GRUP 」\n┃ Streak Grup berhasil dimulai.\n┃ '+r.members.length+' anggota terdaftar otomatis.\n┃ Semua anggota perlu aktif setiap hari.\n┃ Ketik .cekstreak untuk melihat kartu.\n╰┈┈┈┈┈┈┈┈⬡')
  }
  if(sub==='invite') {
    if(!m.isGroup) return replyStreak('Undangan hanya tersedia di grup.')
    const r=s.groups[m.chat]
    if(!r) return replyStreak('Buat Streak Grup dahulu dengan .streak group.')
    const actorJid=await normalizeProfileJid(sock,m.sender)
    const ownerJid=await normalizeProfileJid(sock,r.owner)
    if(!ownerJid||actorJid!==ownerJid) return replyStreak('Hanya pembuat Streak Grup yang dapat mengundang anggota.')
    const targets=[]
    for (const rawJid of mentionList(m)) {
      const jid=await normalizeProfileJid(sock,rawJid)
      if (jid && (jid.endsWith('@s.whatsapp.net')||jid.endsWith('@lid'))) targets.push(jid)
    }
    const ids=[...new Set(targets)].filter(j=>!r.members.includes(j)&&!r.pending.includes(j))
    if(!ids.length) return replyStreak('Tag anggota WhatsApp yang ingin diundang, lalu kirim ulang command.')
    if(r.members.length+r.pending.length+ids.length>10) return replyStreak('Maksimal Streak Grup adalah 10 anggota.')
    r.pending=[...new Set([...r.pending,...ids])]
    save()
    return replyStreak('Undangan berhasil dikirim. Anggota yang ditandai cukup mengetik .streak terima group di grup ini.')
  }
  if(sub==='terima'&&['group','groub'].includes((args[1]||'').toLowerCase())) {
    const r=m.isGroup?s.groups[m.chat]:null
    if(!r) return replyStreak('Undangan harus diterima di grup tempat kamu diundang.')
    const candidates=[...(m.senderIds||[]),m.sender,m.senderPN].filter(Boolean)
    const normalized=[]
    for (const jid of candidates) normalized.push(await normalizeProfileJid(sock,jid))
    let acceptedJid='', acceptedPendingRaw=''
    for (const pendingJid of r.pending||[]) {
      const normalizedPending=await normalizeProfileJid(sock,pendingJid)
      if (normalized.includes(normalizedPending) || candidates.includes(pendingJid) || num(normalizedPending)===num(m.sender)) {
        acceptedJid=normalizedPending
        acceptedPendingRaw=pendingJid
        break
      }
    }
    if(!acceptedJid) return replyStreak('Tidak ada undangan Streak Grup untuk akun ini. Pastikan kamu menerima undangan di grup yang benar.')
    r.pending=r.pending.filter(j=>j!==acceptedPendingRaw)
    if(!r.members.includes(acceptedJid)) r.members.push(acceptedJid)
    r.memberNames[acceptedJid]=m.pushName||num(acceptedJid)
    save()
    return replyStreak('Undangan diterima. Anggota: '+r.members.length+'/10.')
  }
  if(sub==='pulihkan') {
    const group=args[1]?.toLowerCase()==='group'
    if(group&&!m.isGroup) return replyStreak('Pemulihan Streak Grup harus dijalankan di grup asal.')
    if(!group&&m.isGroup) return replyStreak('Pemulihan Streak Duo harus dijalankan di chat pribadi.')
    const r=group?s.groups[m.chat]:s.duo[user]
    if(!r) return replyStreak('Data Streak tidak ditemukan.')
    const today=day(r.timezone||'WIB'), age=r.brokenAt?Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(r.brokenAt+'T00:00:00Z'))/86400000):99
    if(!r.brokenAt||age>7) return replyStreak('Masa pemulihan sudah lewat atau streak belum padam.')
    if((r.recoveries||0)>=3) return replyStreak('Jatah pemulihan sudah habis (maksimal 3 kali).')
    r.recoveries=(r.recoveries||0)+1
    r.streak=Math.max(1,r.previousStreak||r.streak||1)
    r.lastActive=today
    r.history||=[]
    if(!r.history.includes(today)) r.history.push(today)
    r.history=r.history.slice(-30)
    r.score=(Number(r.score)||0)+100
    r.best=Math.max(r.best||0,r.streak)
    r.brokenAt=null
    save()
    return replyStreak('Streak berhasil dipulihkan. Sisa jatah: '+(3-r.recoveries)+'x.')
  }
  if(sub==='nama') {
    const r=s.duo[user], name=args.slice(1).join(' ').trim()
    if(!r) return replyStreak('Mulai Streak dahulu dengan .streak.')
    if(!name) return replyStreak('Gunakan .streak nama <nama>.')
    const senderJid=await normalizeProfileJid(sock,m.sender)
    const ownerJid=await normalizeProfileJid(sock,r.ownerJid)
    if(senderJid && ownerJid && senderJid===ownerJid) r.ownerDisplayName=name.slice(0,32)
    else r.displayName=name.slice(0,32)
    save()
    return replyStreak('Nama akun kamu sendiri berhasil diperbarui di kartu Streak.')
  }
  if(sub==='foto'||sub==='bg') {
    const src=m.quoted?.type==='imageMessage'?m.quoted:(m.type==='imageMessage'?m:null)
    if(!src) return replyStreak('Balas gambar dengan .streak '+sub+'.')
    const r=s.duo[user]
    if(!r) return replyStreak('Mulai Streak dahulu dengan .streak.')
    const buf=await src.download(), dir=path.join(config.root,'database','streak-assets')
    fs.mkdirSync(dir,{recursive:true})
    const file=path.join(dir,user+'-'+sub+'.jpg'); fs.writeFileSync(file,buf)
    r[sub==='foto'?'photoPath':'backgroundPath']=file; save()
    return replyStreak('File '+sub+' berhasil disimpan untuk kartu Streak.')
  }
  if(sub==='latar-nama') {
    const r=s.duo[user]; if(!r) return replyStreak('Mulai Streak dahulu dengan .streak.')
    const colors={cyan:'#67e8f9',blue:'#60a5fa',pink:'#f9a8d4',white:'#ffffff',gold:'#fbbf24'}; const requested=(args[1]||'cyan').toLowerCase(); r.nameColor=colors[requested]||(/^#[0-9a-f]{6}$/i.test(requested)?requested:colors.cyan); save(); return replyStreak('Warna nama kartu berhasil diatur.')
  }
  if(sub==='wib'||sub==='wita'||!sub) {
    if(m.isGroup) return replyStreak('Streak Duo harus dimulai melalui chat pribadi. Untuk grup, gunakan .streak group.')
    const tz=(sub||'wib').toUpperCase()
    const existed=!!s.duo[user]
    const r=s.duo[user] ||= {streak:0,score:0,totalMessages:0,recoveries:0,history:[],startedAt:day(tz)}
    const peerJid=await normalizeProfileJid(sock,m.chat)
    const selfJid=await normalizeProfileJid(sock,sock.user?.id||(String(config.owner?.[0]||'').replace(/\D/g,'')+'@s.whatsapp.net'))
    r.timezone=tz
    r.userJid=peerJid
    r.ownerJid=selfJid
    r.displayName ||= (!m.fromMe?m.pushName:'')||sock.store?.contacts?.[peerJid]?.name||sock.store?.contacts?.[peerJid]?.notify||num(peerJid)
    r.startedAt ||= day(tz)
    save()
    return replyStreak('Streak Duo '+(existed?'aktif':'berhasil dimulai')+'. Zona waktu: '+tz+'. Ketik .cekstreak untuk melihat kartu.')
  }
  return replyStreak(help())
}

async function onStreakMessage({sock,m,parsed}) {
  if(parsed||!m.text) return false
  const user=num(m.isGroup ? m.sender : m.chat)
  if(!m.isGroup) {
    const r=store().duo[user]
    if(!r) return false
    const today=day(r.timezone||'WIB')
    if(advance(r,today)) {
      save()
      if(r.lastBotReply!==today) {
        r.lastBotReply=today; save()
        await sock.sendMessage(m.chat,{text:'╭┈┈⬡「 STREAK TERCATAT 」\n┃ Aktivitas hari ini berhasil dicatat.\n┃ Streak saat ini: '+r.streak+' hari.\n┃ Tetap aktif setiap hari agar tidak terputus.\n╰┈┈┈┈┈┈┈┈⬡'},{quoted:m.raw}).catch(()=>{})
      }
    }
    return false
  }
  const r=store().groups[m.chat]
  if(!r) return false
  const actorJid=await normalizeProfileJid(sock,m.sender)
  const memberKey=(r.members||[]).find(j=>j===actorJid || num(j)===num(actorJid))
  if(!memberKey) return false
  const today=day(r.timezone||'WIB')
  r.activity ||= {}
  r.totalMessages=(r.totalMessages||0)+1
  if(r.activity[memberKey]===today) { save(); return false }
  r.activity[memberKey]=today
  if(r.members.length>0&&r.members.every(j=>r.activity[j]===today)&&r.lastActive!==today) {
    if(r.score==null) r.score=(Number(r.streak)||0)*100
    if(!r.lastActive) r.streak=1
    else if(r.lastActive===prevDay(today)) r.streak=(r.streak||0)+1
    else {r.brokenAt ||= nextDay(r.lastActive);r.previousStreak=r.streak||0;r.streak=1}
    r.lastActive=today; r.score=(Number(r.score)||0)+100; r.best=Math.max(r.best||0,r.streak||0); r.history||=[]; if(!r.history.includes(today)) r.history.push(today); r.history=r.history.slice(-30)
    await sock.sendMessage(m.chat,{text:'╭┈┈⬡「 STREAK GRUP 」\n┃ Semua anggota aktif hari ini.\n┃ Streak grup: '+r.streak+' hari.\n╰┈┈┈┈┈┈┈┈⬡'}).catch(()=>{})
  }
  save(); return false
}

async function runCheck(ctx) {
  const r=ctx.m.isGroup?store().groups[ctx.m.chat]:store().duo[num(ctx.m.chat)]
  if(!r) return ctx.m.reply(ctx.m.isGroup?'Belum ada Streak Grup. Ketik .streak group.':'Belum ada Streak Duo. Ketik .streak untuk memulai.')
  return sendCard(ctx.sock,ctx.m,r,ctx.m.isGroup)
}

export default [
  {name:'streak',category:'fun',desc:'Streak Duo dengan bot dan Streak Grup',usage:'[help|wib|wita|group|invite|pulihkan|nama|foto|bg]',display:['.streak'],run:runStreak,onMessage:onStreakMessage},
  {name:'cekstreak',category:'fun',desc:'Tampilkan kartu HTML Streak',hidden:true,run:runCheck}
]
