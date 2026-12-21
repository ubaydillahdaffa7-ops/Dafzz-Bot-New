'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
// Unggah buffer -> URL publik. Dulu lewat telegra.ph/upload (sudah mati); sekarang lewat lib/uploader.js (catbox -> uguu -> tmpfiles -> 0x0.st).
async function uploadFile(buffer, filename = 'file') {
  return require("../../uploader.js").upload(buffer, { filename })
}
exports.default = uploadFile
