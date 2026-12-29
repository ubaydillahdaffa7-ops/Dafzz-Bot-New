'use strict'
const FormData = require('form-data')
const fetch = require('./newlib/fetch.js')

async function uploadPublicFile(buffer, filename, mime, temporary = false) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error('File kosong atau tidak valid.')
  if (buffer.length > 100 * 1024 * 1024) throw new Error('Ukuran file melebihi batas aman bot (100 MB).')
  const form = new FormData()
  form.append('reqtype', 'fileupload')
  if (temporary) form.append('time', '1h')
  form.append('fileToUpload', buffer, { filename, contentType: mime || 'application/octet-stream' })

  const endpoint = temporary
    ? 'https://litterbox.catbox.moe/resources/internals/api.php'
    : 'https://catbox.moe/user/api.php'
  const response = await fetch(endpoint, {
    method: 'POST',
    body: form,
    headers: form.getHeaders(),
    timeout: 120000
  })
  const result = (await response.text()).trim()
  if (!response.ok) throw new Error('Server upload menolak permintaan (' + response.status + ').')
  if (!/^https:\/\/(?:files|litter)\.catbox\.moe\//i.test(result)) {
    throw new Error(result.slice(0, 240) || 'Server tidak mengembalikan URL file.')
  }
  return result
}

module.exports = { uploadPublicFile }
