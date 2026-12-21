/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;

const fs = require('fs')
const path = require('path')

function formatSuperRaw(obj, indent = 2, level = 0, keyName = '') {
    const pad = ' '.repeat(indent * level)
    const padInner = ' '.repeat(indent * (level + 1))

    if (obj === null) return 'null'
    if (obj === undefined) return 'undefined'

    if (typeof obj === 'string') {
        const bufferKeys = [
            'mediaKey', 'fileSha256', 'fileEncSha256', 'messageSecret', 'jpegThumbnail',
            'backgroundArgb', 'botMessageSecret', 'senderKeyHash', 'recipientKeyHash',
            'axolotlSenderKeyDistributionMessage', 'signature', 'macKey'
        ]
        if (bufferKeys.includes(keyName) && obj.length > 10) {
            return `Buffer.from("${obj}", "base64")`
        }

        if (obj.length > 20 && /^[a-zA-Z0-9+/]+={0,2}$/.test(obj)) {
            try {
                const decoded = Buffer.from(obj, 'base64').toString('utf-8')
                if ((decoded.startsWith('{') && decoded.endsWith('}')) || (decoded.startsWith('[') && decoded.endsWith(']'))) {
                    const parsed = JSON.parse(decoded)
                    const innerJS = formatSuperRaw(parsed, indent, level + 1, keyName)
                    return `Buffer.from(JSON.stringify(${innerJS}, null, 2)).toString('base64')`
                }
            } catch (e) { }
        }
        return JSON.stringify(obj)
    }

    if (typeof obj === 'number' || typeof obj === 'boolean') return String(obj)

    if (obj && typeof obj.low === 'number' && typeof obj.high === 'number' && typeof obj.unsigned === 'boolean') {
        let longVal = 0
        try {
            longVal = (obj.high * 4294967296) + (obj.low >>> 0)
        } catch { }
        return `"${longVal}"`
    }

    if (Buffer.isBuffer(obj) || obj instanceof Uint8Array || (obj && obj.type === 'Buffer' && Array.isArray(obj.data))) {
        const buf = Buffer.isBuffer(obj) ? obj : (obj.data ? Buffer.from(obj.data) : Buffer.from(obj))
        try {
            const decoded = buf.toString('utf-8')
            if ((decoded.startsWith('{') && decoded.endsWith('}')) || (decoded.startsWith('[') && decoded.endsWith(']'))) {
                const parsed = JSON.parse(decoded)
                const innerJS = formatSuperRaw(parsed, indent, level + 1, keyName)
                return `Buffer.from(JSON.stringify(${innerJS}, null, 2)).toString('base64')`
            }
        } catch (e) { }
        return `Buffer.from("${buf.toString('base64')}", "base64")`
    }

    if (Array.isArray(obj)) {
        if (obj.length === 0) return '[]'
        const items = obj.map(item => `${padInner}${formatSuperRaw(item, indent, level + 1, keyName)}`)
        return `[\n${items.join(',\n')}\n${pad}]`
    }

    if (typeof obj === 'object') {
        const keys = Object.keys(obj).filter(k => obj[k] !== null && obj[k] !== undefined)
        if (keys.length === 0) return '{}'
        const entries = keys.map(key => {
            const val = formatSuperRaw(obj[key], indent, level + 1, key)
            const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `"${key}"`
            return `${padInner}${safeKey}: ${val}`
        })
        return `{\n${entries.join(',\n')}\n${pad}}`
    }
    return String(obj)
}

async function handler(m, { dinomd, isCreator, Reply, command, isPremium, text, sleep, checkLimit, addLimit, prefix, store }) {
    try {
        if (!isCreator) {
            return Reply('✕ *Owner Only!*')
        }

        const cmd = String(command || '').toLowerCase()

        if (cmd === 'runcrm') {
            if (!global.lastCrmCode || !global.lastCrmCode[m.sender]) {
                return Reply('✕ Tidak ada kode CRM terakhir yang ditemukan.\n\n> Ketik *.crm --snipp* sambil reply pesan dulu.')
            }

            let code = global.lastCrmCode[m.sender]

            try {
                const AsyncFunction = Object.getPrototypeOf(async function () { }).constructor
                const fn = new AsyncFunction('sock', 'dinomd', 'm', 'Reply', code)

                await fn(dinomd, dinomd, m, Reply)

                return Reply('✓ Kode CRM berhasil dieksekusi!')
            } catch (e) {
                console.error('[RUNCRM ERROR]', e)
                return Reply('✕ Error saat menjalankan CRM:\n> ' + e.message)
            }
        }

        if (!m.quoted) {
            return Reply('✕ Reply pesan target untuk meng-copy payload.\n\n> Contoh: reply pesan apa saja, lalu ketik *.crm --snipp*')
        }

        const q = (text || '').toString()
        const isPM = q.toLowerCase().includes('--pm')
        const isSnipp = q.toLowerCase().includes('--snipp') || q.toLowerCase().includes('--snip')
        const targetChat = isPM ? m.sender : m.chat

        let pureWAMessage = null
        let forwardedAiBotMessageInfo = null
        let source = ''

        const quotedId = m.quoted?.id || m.message?.extendedTextMessage?.contextInfo?.stanzaId

        const activeStore = store || dinomd?.store || global.store

        if (activeStore) {
            if (typeof activeStore.loadMessage === 'function') {
                try {
                    const msg = await activeStore.loadMessage(targetChat, quotedId)
                    if (msg && msg.message) {
                        pureWAMessage = msg.message
                        forwardedAiBotMessageInfo = msg.forwardedAiBotMessageInfo || null
                        source = 'store_loadMessage'
                    }
                } catch (e) { }
            }

            if (!pureWAMessage && activeStore.messages instanceof Map) {
                for (const [jid, jidMsgs] of activeStore.messages.entries()) {
                    if (jidMsgs instanceof Map && jidMsgs.has(quotedId)) {
                        const msg = jidMsgs.get(quotedId)
                        if (msg && msg.message) {
                            pureWAMessage = msg.message
                            forwardedAiBotMessageInfo = msg.forwardedAiBotMessageInfo || null
                            source = 'store_map_loop'
                            break
                        }
                    }
                }
            }
        }

        if (!pureWAMessage && m.quoted?.message) {
            pureWAMessage = m.quoted.message
            source = 'quoted_fallback (WARNING: Mungkin terpotong WhatsApp)'
        }

        if (!pureWAMessage) {
            return Reply('✕ Gagal mengambil payload!\n\n> Pastikan kamu me-reply pesan yang masih ada di sesi saat ini.')
        }

        pureWAMessage = JSON.parse(JSON.stringify(pureWAMessage))

        const messageKeys = Object.keys(pureWAMessage)
        const primaryType = messageKeys.find(k => k === 'botForwardedMessage') ||
                            messageKeys.find(k => k !== 'messageContextInfo') ||
                            messageKeys[0] || 'unknown'

        const optionsObj = '{}'
        let jsCode

        const prefixReturn = (cmd === 'insp' || cmd === 'inspect') ? 'return ' : ''

        if (forwardedAiBotMessageInfo) {
            jsCode = `const msg = ${formatSuperRaw(pureWAMessage, 2, 0)};\nmsg.forwardedAiBotMessageInfo = ${formatSuperRaw(forwardedAiBotMessageInfo, 2, 0)};\n${prefixReturn}await dinomd.relayMessage(\n m.chat,\n msg,\n ${optionsObj}\n);`
        } else {
            jsCode = `${prefixReturn}await dinomd.relayMessage(\n m.chat,\n ${formatSuperRaw(pureWAMessage, 2, 1)},\n ${optionsObj}\n);`
        }

        const tempDir = path.join(__dirname, '..', '..', 'tmp')
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })

        const safeName = `crm_${primaryType}_${Date.now()}.js`
        const fileName = path.join(tempDir, safeName)

        fs.writeFileSync(fileName, jsCode, 'utf8')

        if (!global.lastCrmCode) global.lastCrmCode = {}
        global.lastCrmCode[m.sender] = jsCode

        if (isSnipp) {
            const senderJid = m.quoted?.sender || 'Unknown'
            const sourceInfo = source ? `\n- ⌬ *Source* : ${source}` : ''

            const caption = `> *Halo ${m.pushName || 'Owner'}, berikut raw payload (CRM) dari pesan yang kamu minta*\n` +
                `- ☰ _File : \`${safeName}\`_\n` +
                `- _Type : \`${primaryType}\`_\n` +
                `- ◉ _Sender : \`${senderJid}\`_${sourceInfo}\n\n` +
                '```javascript\n' + jsCode + '\n```\n\n' +
                '*Note :* Salin kode di atas, lalu ketik *.runcrm* untuk execute ulang.'

            try {
                await dinomd.sendMessage(targetChat, {
                    text: caption,
                    mentions: [senderJid]
                }, { quoted: m })
            } catch (err) {
                console.error('[CRM SNIPP ERROR]', err)
                const fallbackCaption = jsCode.length > 65536
                    ? '> Kode terpotong karena batas caption WA. Buka file untuk melihat kode utuh'
                    : jsCode

                await dinomd.sendMessage(targetChat, {
                    document: fs.readFileSync(fileName),
                    fileName: safeName,
                    mimetype: 'application/javascript',
                    caption: fallbackCaption
                }, { quoted: m })
            }

        } else {
            const finalCaption = jsCode.length > 65536
                ? '> Kode terpotong karena batas caption WA. Buka file untuk melihat kode utuh'
                : jsCode

            await dinomd.sendMessage(targetChat, {
                document: fs.readFileSync(fileName),
                fileName: safeName,
                caption: finalCaption,
                mimetype: 'application/javascript'
            }, { quoted: m })
        }

        setTimeout(() => {
            if (fs.existsSync(fileName)) {
                try { fs.unlinkSync(fileName) } catch (e) { }
            }
        }, 60000)

    } catch (error) {
        console.error('[CRM PLUGIN ERROR]', error)
        Reply(`✕ Gagal memproses CRM:\n> ${error.message}`)
    }
}

module.exports = handler

Object.assign(module.exports, {
    command: ['crm', 'insp', 'inspect', 'copyrelaymessage'],
    category: 'tools',
    description: 'Mengcopy raw JSON payload dari sebuah pesan murni (Developer)',
    usage: '.crm / .insp [--pm] [--snipp] (reply pesan)',
    isOwner: true,
    isEnabled: true
})

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
