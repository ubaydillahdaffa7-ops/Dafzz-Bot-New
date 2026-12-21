// Config V15 → semua nilai diisi dari ../config.js oleh lib/legacy.js (credentials)
const h = require('./library/configHelper')
Object.defineProperty(h, 'APIkey', { get: () => global.APIkey || {}, configurable: true })
Object.defineProperty(h, 'imgbbKey', { get: () => (global.credentialsKeys && global.credentialsKeys.imgbbKey) || '', configurable: true })
module.exports = h
