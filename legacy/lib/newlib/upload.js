// Unggah buffer ke host sementara -> URL. Dipakai fitur tambahan (uploadImage / uploader / uploadPomf).
'use strict'

async function uploader(buffer) {
  if (!Buffer.isBuffer(buffer)) throw new TypeError('Buffer diperlukan')
  return require('../uploader').upload(buffer) // catbox -> uguu -> tmpfiles -> 0x0.st (rantai fallback, lib/apichain.js)
}

module.exports = { __esModule: true, default: uploader, uploader, uploadImage: uploader, uploadPomf: uploader }
