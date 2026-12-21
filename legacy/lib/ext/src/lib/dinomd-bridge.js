'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxDef = (m) => (m && m.__esModule ? m.default : m);
const __vxExports = {};
// Compatibility bridge: fitur port DAFZZ BOT wajib berjalan di atas core DAFZZ BOT.
const { getDatabase } = require("./dinomd-database.e4.js");
const { "f": httpRequest } = require("./dinomd-http.js");
const { fetchJson, randomInt, md5 } = require("./dinomd-utils.e7.js");
const { sendText } = require("./dinomd-message.js");
const { dinomdApiManager } = require("./dinomd-apimanager.e7.js");
const config = __vxDef(require("../../config.e7.js"));



async function riooJson(url, options = {}) {
  const { method = "GET", headers = {}, body = null, timeout } = options;
  if (timeout) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  return fetchJson(url, options.fetchOptions || {});
}

Object.defineProperty(__vxExports, "getDatabase", { enumerable: true, get: () => getDatabase });
Object.defineProperty(__vxExports, "httpRequest", { enumerable: true, get: () => httpRequest });
Object.defineProperty(__vxExports, "fetchJson", { enumerable: true, get: () => fetchJson });
Object.defineProperty(__vxExports, "randomInt", { enumerable: true, get: () => randomInt });
Object.defineProperty(__vxExports, "md5", { enumerable: true, get: () => md5 });
Object.defineProperty(__vxExports, "sendText", { enumerable: true, get: () => sendText });
Object.defineProperty(__vxExports, "dinomdApiManager", { enumerable: true, get: () => dinomdApiManager });
Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => config });
Object.defineProperty(__vxExports, "riooJson", { enumerable: true, get: () => riooJson });
Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
