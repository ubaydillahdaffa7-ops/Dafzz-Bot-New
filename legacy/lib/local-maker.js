"use strict"
const sharp = require("sharp")
const esc = s => String(s ?? "").replace(/[<>&"']/g, c => ({ "<":"&lt;", ">":"&gt;", "&":"&amp;", '"':"&quot;", "'":"&apos;" })[c])
const wrap = (s,n=28,max=5) => { const out=[]; let line=""; for(const w of String(s||"").trim().split(/\s+/).filter(Boolean)){const next=line?line+" "+w:w;if(next.length>n&&line){out.push(line);line=w}else line=next} if(line)out.push(line); return out.slice(0,max) }
async function renderTextCard({title,text,footer="DAFZZ BOT • LOCAL RENDER",accent="#5eead4"}) {
 const lines=wrap(text,30,6).map((s,i)=>'<text x="600" y="'+(430+i*66)+'" text-anchor="middle" font-family="Arial" font-size="40" font-weight="700" fill="#f8fafc">'+esc(s)+'</text>').join("")
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#101827"/><stop offset="1" stop-color="#263449"/></linearGradient><pattern id="p" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#fff" stroke-opacity=".06"/></pattern></defs><rect width="1200" height="900" fill="url(#b)"/><rect width="1200" height="900" fill="url(#p)"/><rect x="54" y="54" width="1092" height="792" rx="38" fill="#0b1220" fill-opacity=".55" stroke="'+accent+'" stroke-width="5"/><rect x="90" y="105" width="1020" height="110" rx="20" fill="'+accent+'"/><text x="600" y="176" text-anchor="middle" font-family="Arial" font-size="48" font-weight="800" fill="#07111f">'+esc(title)+'</text>'+lines+'<text x="600" y="785" text-anchor="middle" font-family="Arial" font-size="24" fill="#94a3b8">'+esc(footer)+'</text></svg>'
 return sharp(Buffer.from(svg)).png().toBuffer()
}
async function renderJarvisMeme(text) {
 const lines=wrap(text,26,5).map((s,i)=>'<text x="600" y="'+(470+i*68)+'" text-anchor="middle" font-family="Arial" font-size="42" font-weight="700" fill="#e0f2fe">'+esc(s)+'</text>').join("")
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><defs><linearGradient id="s" x2="1" y2="1"><stop stop-color="#07111f"/><stop offset=".55" stop-color="#12304a"/><stop offset="1" stop-color="#07111f"/></linearGradient><radialGradient id="g"><stop stop-color="#38bdf8" stop-opacity=".5"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="900" fill="url(#s)"/><circle cx="600" cy="410" r="430" fill="url(#g)"/><g fill="none" stroke="#38bdf8" stroke-width="3"><circle cx="600" cy="420" r="290"/><circle cx="600" cy="420" r="250" stroke-dasharray="12 18"/></g><text x="600" y="170" text-anchor="middle" font-family="Arial" font-size="54" font-weight="800" fill="#7dd3fc" letter-spacing="8">J.A.R.V.I.S</text><text x="600" y="235" text-anchor="middle" font-family="Arial" font-size="24" fill="#bae6fd">PERSONAL ASSISTANT</text><rect x="110" y="300" width="980" height="390" rx="34" fill="#061321" fill-opacity=".72" stroke="#38bdf8" stroke-width="4"/><text x="600" y="385" text-anchor="middle" font-family="Arial" font-size="25" fill="#7dd3fc">USER REQUEST</text>'+lines+'<text x="600" y="810" text-anchor="middle" font-family="Arial" font-size="22" fill="#7dd3fc">DAFZZ BOT • LOCAL TEMPLATE</text></svg>'
 return sharp(Buffer.from(svg)).png().toBuffer()
}
async function renderTwoButtonsMeme(left,right,title="PILIHAN SULIT") {
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#312e81"/><stop offset="1" stop-color="#111827"/></linearGradient></defs><rect width="1200" height="900" fill="url(#b)"/><text x="600" y="115" text-anchor="middle" font-family="Arial" font-size="42" font-weight="800" fill="#fff">'+esc(title)+'</text><g transform="translate(600 400)"><circle r="170" fill="#fbbf24" opacity=".18"/><circle r="110" fill="#fef3c7"/><path d="M-72 -22Q-35 -55 0 -22Q35 -55 72 -22" fill="none" stroke="#78350f" stroke-width="14" stroke-linecap="round"/><path d="M-58 55Q0 10 58 55" fill="none" stroke="#78350f" stroke-width="13" stroke-linecap="round"/></g><rect x="70" y="665" width="500" height="150" rx="28" fill="#ef4444" stroke="#fff" stroke-width="8"/><rect x="630" y="665" width="500" height="150" rx="28" fill="#2563eb" stroke="#fff" stroke-width="8"/><text x="320" y="755" text-anchor="middle" font-family="Arial" font-size="34" font-weight="800" fill="#fff">'+esc(wrap(left,22,2).join(" "))+'</text><text x="880" y="755" text-anchor="middle" font-family="Arial" font-size="34" font-weight="800" fill="#fff">'+esc(wrap(right,22,2).join(" "))+'</text><text x="600" y="865" text-anchor="middle" font-family="Arial" font-size="20" fill="#cbd5e1">DAFZZ BOT • LOCAL TEMPLATE</text></svg>'
 return sharp(Buffer.from(svg)).png().toBuffer()
}
async function downloadImage(input) {
 const url=new URL(String(input||"").trim())
 if(!["http:","https:"].includes(url.protocol)||url.username||url.password)throw new Error("URL gambar harus HTTP/HTTPS tanpa kredensial.")
 const h=url.hostname.toLowerCase()
 if(h==="localhost"||h.endsWith(".local")||h.endsWith(".internal")||/^(127\.|10\.|192\.168\.|169\.254\.)/.test(h)||/^172\.(1[6-9]|2\d|3[01])\./.test(h))throw new Error("Alamat host lokal tidak diizinkan.")
 const res=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{"user-agent":"DAFZZ-BOT-LocalMaker/1.0",accept:"image/*"}})
 if(!res.ok)throw new Error("Gagal mengambil gambar (HTTP "+res.status+").")
 if(!(res.headers.get("content-type")||"").toLowerCase().startsWith("image/"))throw new Error("URL tidak mengarah ke file gambar.")
 if(Number(res.headers.get("content-length")||0)>8*1024*1024)throw new Error("Ukuran gambar maksimal 8 MB.")
 const data=Buffer.from(await res.arrayBuffer())
 if(!data.length||data.length>8*1024*1024)throw new Error("Gambar kosong atau melebihi 8 MB.")
 return sharp(data,{limitInputPixels:24000000,failOn:"error"}).rotate().resize(540,720,{fit:"cover"}).jpeg({quality:88}).toBuffer()
}
async function renderBeautifulMeme(u1,u2) {
 const [a,b]=await Promise.all([downloadImage(u1),downloadImage(u2)])
 const ov=label=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="540" height="720"><defs><linearGradient id="g" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs><rect width="540" height="720" fill="url(#g)"/><text x="270" y="665" text-anchor="middle" font-family="Arial" font-size="32" font-weight="800" fill="#fff">'+esc(label)+'</text></svg>')
 const x=await sharp(a).composite([{input:ov("MOMENT 01")}]).jpeg().toBuffer()
 const y=await sharp(b).composite([{input:ov("MOMENT 02")}]).jpeg().toBuffer()
 return sharp({create:{width:1080,height:720,channels:3,background:"#111827"}}).composite([{input:x,left:0,top:0},{input:y,left:540,top:0}]).jpeg({quality:88}).toBuffer()
}
module.exports={renderTextCard,renderJarvisMeme,renderTwoButtonsMeme,renderBeautifulMeme}
