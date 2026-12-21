/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

const NOT_READY = 'Scraper MyXL belum dipasang (file src/scraper/myxl.js asli belum ada).'

const normalizePhone = (num = '') => {
    const digits = String(num).replace(/\D/g, '')
    return digits.startsWith('0') ? '62' + digits.slice(1) : digits
}

module.exports = {
    normalizePhone,
    requestOTP: async () => { throw new Error(NOT_READY) },
    verifyOTP: async () => { throw new Error(NOT_READY) },
    getQuota: async () => { throw new Error(NOT_READY) },
    getProfile: async () => { throw new Error(NOT_READY) },
    getBalance: async () => { throw new Error(NOT_READY) }
}
