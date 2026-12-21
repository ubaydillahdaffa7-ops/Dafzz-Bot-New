// DAFZZ BOT
'use strict'
const sharp = require('sharp')
function getBlock(level) { const value = Math.min(Math.max(Number(level) || 12, 1), 40); return 41 - value }
async function pixelArt(inputBuffer, level) {
  const image = sharp(inputBuffer).rotate().ensureAlpha()
  const meta = await image.metadata()
  if (!meta.width || !meta.height || meta.width * meta.height > 16000000) throw new Error('Ukuran gambar terlalu besar (maksimal 16 MP).')
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  const output = Buffer.alloc(data.length), block = getBlock(level), width = info.width, height = info.height
  for (let y=0; y<height; y+=block) for (let x=0; x<width; x+=block) {
    let r=0,g=0,b=0,a=0,count=0
    for (let yy=y; yy<Math.min(y+block,height); yy++) for (let xx=x; xx<Math.min(x+block,width); xx++) {
      const i=(yy*width+xx)*4; r+=data[i];g+=data[i+1];b+=data[i+2];a+=data[i+3];count++
    }
    r=Math.round(r/count);g=Math.round(g/count);b=Math.round(b/count);a=Math.round(a/count)
    for (let yy=y; yy<Math.min(y+block,height); yy++) for (let xx=x; xx<Math.min(x+block,width); xx++) {
      const i=(yy*width+xx)*4; output[i]=r;output[i+1]=g;output[i+2]=b;output[i+3]=a
    }
  }
  return sharp(output,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer()
}
module.exports = {
  name: 'topixel', alias: ['pixelart'], category: 'maker', desc: 'Ubah foto menjadi pixel art retro.',
  async run({m,sock,text,args=[],reply,prefix,command}) {
    let target = m.quoted || m
    let media = null
    try {
      const mime = target.mimetype || target.msg?.mimetype || target.mtype || target.type || ''
      if (!/image/i.test(mime) && !target.isImage) return reply(`Kirim atau reply foto dengan caption ${prefix}${command} [level 1-40].`)
      if (typeof target.download === 'function') media = await target.download()
      else if (typeof m.download === 'function') media = await m.download()
    } catch (e) { return reply('Gagal membaca foto. Coba kirim ulang sebagai gambar.') }
    if (!media || !Buffer.isBuffer(media)) return reply('Foto tidak terbaca. Coba reply gambar lalu ketik perintah lagi.')
    const level = Number(args[0] || String(text||'').trim().split(/\s+/)[0] || 12)
    if (!Number.isFinite(level) || level < 1 || level > 40) return reply('Level harus angka 1 sampai 40.')
    const key=m.msg?.key||m.key
    const react=async(e)=>{if(key) await sock.sendMessage(m.chat,{react:{text:e,key}}).catch(()=>{})}
    try {
      await react('⏳')
      const image = await pixelArt(media,level)
      await sock.sendMessage(m.chat,{image,caption:`👾 *PIXEL ART BERHASIL*\nLevel: ${level}/40`},{quoted:m.msg||m})
      await react('✅')
    } catch(e) { console.error('[topixel]',e); await react('❌'); return reply('Gagal membuat pixel art. Pastikan format gambar didukung.') }
  }
}
