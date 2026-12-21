/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const NOUN = 'kelucuan'

const TXT = [
     ['{n} nol besar. Sama sekali tidak terdeteksi, alat ukurnya sampai bingung.', 'Kosong melompong. Tidak ada {n} sedikit pun, mungkin sedang libur panjang.'],
     ['Nyaris tak terlihat. Perlu kaca pembesar buat nemuin {n}-nya.', 'Sangat rendah. Tapi tenang, semua legenda pernah mulai dari bawah.'],
     ['Masih sangat kurang. Butuh banyak usaha dan doa.', 'Rendah banget. Jangan menyerah, masih ada jalan.'],
     ['Di bawah rata-rata. Ada bibit, tinggal disiram tiap hari.', 'Kurang, tapi belum parah. Masih bisa diperbaiki.'],
     ['Mulai kelihatan sedikit. Terus semangat, jangan kendor.', 'Lumayan lah, walau belum bisa dibanggakan.'],
     ['Hampir setengah jalan. Standar orang biasa, aman.', 'Pas-pasan tapi nyaman. Tidak mengecewakan, tidak mengagumkan.'],
     ['Di atas rata-rata. Mulai ada yang melirik nih.', 'Lumayan bagus! Sudah lewat setengah, tinggal dipoles.'],
     ['Bagus! Banyak orang yang diam-diam mengakuinya.', 'Mantap. {n}-nya sudah kelihatan dari jauh.'],
     ['Keren banget! Level ini jarang dimiliki orang.', 'Hebat. Sudah masuk kelas atas, tinggal sedikit lagi.'],
     ['Luar biasa! Hampir sempurna, orang-orang pasti iri.', 'Wow, ini level elite. Layak jadi panutan.'],
     ['Nyaris sempurna! Kurang sedikit lagi jadi legenda.', 'Dewa banget. Alat ukur sampai hampir meledak.'],
     ['SEMPURNA 100%! Level legenda, tidak ada tandingannya. Semua orang tunduk.', 'MAKSIMAL! {n}-nya menembus batas, layak diabadikan dalam sejarah.'],
]

const tierOf = p => (p === 0 ? 0 : p === 100 ? 11 : Math.min(10, Math.ceil(p / 10)))
const SPIN = ['◐', '◓', '◑', '◒']
const STATUS = ['Memindai data', 'Mengukur level', 'Menganalisis aura', 'Menghitung skor', 'Membandingkan dengan database', 'Hampir selesai', 'Finalisasi hasil']
const sleep = ms => new Promise(r => setTimeout(r, ms))
const pick = a => a[Math.floor(Math.random() * a.length)]
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const bar = (p, w = 12) => '█'.repeat(Math.round((p / 100) * w)) + '░'.repeat(w - Math.round((p / 100) * w))

function steps() {
    const out = []
    let p = 0
    while (p < 100) { p = Math.min(100, p + 6 + Math.floor(Math.random() * 15)); out.push(p) }
    if (out[out.length - 1] !== 100) out.push(100)
    return out
}

function targetOf(m, text) {
    const set = new Set(m.mentionedJid || [])
    if (m.quoted?.sender) set.add(m.quoted.sender)
    for (const w of String(text || '').split(/[\s,]+/)) {
        const n = w.replace(/[^0-9]/g, '')
        if (n.length >= 8 && n.length <= 15) set.add(n + '@s.whatsapp.net')
    }
    return [...set][0]
}

const busy = new Set()

let handler = async (m, { sock, text, reply }) => {
    if (busy.has(m.sender)) return reply('Tunggu hasil cek sebelumnya selesai dulu ya.')
    busy.add(m.sender)

    const t = targetOf(m, text)
    const who = t || m.sender
    const mentions = [who]
    const label = t && t !== m.sender ? '@' + t.split('@')[0] : 'mu'
    const title = `${NOUN}${label === 'mu' ? '' : ' '}${label}`
    const NN = cap(title)

    try {
        try { await sock.sendPresenceUpdate('composing', m.chat) } catch {}
        const seq = steps()
        const frame = (p, i) => `*CEK HUMORIS*\n\n${SPIN[i % SPIN.length]} ${STATUS[Math.min(STATUS.length - 1, Math.floor((p / 100) * STATUS.length))]}...\n\n${bar(p)} *${p}%*\n\n_Mengukur ${title}_`

        const sent = await sock.sendMessage(m.chat, { text: frame(0, 0), mentions }, { quoted: m })
        let canEdit = true
        for (let i = 0; i < seq.length; i++) {
            await sleep(750 + Math.floor(Math.random() * 350))
            try { await sock.sendMessage(m.chat, { text: frame(seq[i], i + 1), edit: sent.key, mentions }) } catch { canEdit = false; break }
        }

        const p = Math.floor(Math.random() * 101)
        const line = pick(TXT[tierOf(p)]).replace(/\{n\}/g, NOUN)
        const result = `*CEK HUMORIS*\n\n${bar(p)} *${p}%*\n\nTingkat ${title}: *${p}%*\n\n${line}\n\n_Hanya hiburan, jangan baper._`

        await sleep(600)
        if (canEdit) {
            try { await sock.sendMessage(m.chat, { text: result, edit: sent.key, mentions }); return } catch {}
        }
        await sock.sendMessage(m.chat, { text: result, mentions }, { quoted: m })
    } catch (e) {
        console.log('[cekhumoris]', e.message)
        reply('Gagal menjalankan cek: ' + e.message)
    } finally {
        try { await sock.sendPresenceUpdate('paused', m.chat) } catch {}
        busy.delete(m.sender)
    }
}

handler.help = ['cekhumoris [@user]']
handler.command = ['cekhumoris']
handler.tags = ['cek']
handler.hide = ['cekhumoris']

export default handler
