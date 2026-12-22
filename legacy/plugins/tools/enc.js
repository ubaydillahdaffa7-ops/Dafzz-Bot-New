// tools/enc — satu file: metadata + kode fitur (gabungan dari engine2/plugins/tools/enc.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": ["obfuscate","encrypt","enc"],
  "category": "tools",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur encrypt (dari DAFZZ BOT-pack)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/enc", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/enc.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const JavaScriptObfuscator = __vxDef(require("javascript-obfuscator"));
  
  let handler = async (m, { args = [] }) => {
      const modes = ["low", "high"];
      const usage = "Reply kode JavaScript yang ingin di-obfuscate, lalu ketik salah satu:\\n.obfuscate low\\n.obfuscate high";
      const source = String(m.quoted?.text || "").trim();
      if (!source) return m.reply(usage);

      const type = String(args[0] || "").toLowerCase();
      if (!modes.includes(type)) return m.reply(usage);
      if (source.length > 50000) return m.reply("✕ Kode terlalu panjang. Batas maksimal 50.000 karakter.");

      try {
          const options = type === "high"
              ? {
                  compact: true,
                  controlFlowFlattening: true,
                  controlFlowFlatteningThreshold: 0.75,
                  numbersToExpressions: true,
                  simplify: true,
                  stringArray: true,
                  stringArrayShuffle: true,
                  stringArrayThreshold: 0.75,
                  splitStrings: true,
                  splitStringsChunkLength: 5,
                  sourceMap: false
              }
              : {
                  compact: true,
                  controlFlowFlattening: false,
                  deadCodeInjection: false,
                  numbersToExpressions: true,
                  simplify: true,
                  stringArray: true,
                  stringArrayShuffle: true,
                  stringArrayThreshold: 0.25,
                  splitStrings: false,
                  sourceMap: false
              };

          const output = JavaScriptObfuscator.obfuscate(source, options).getObfuscatedCode();
          if (!output) throw new Error("Hasil obfuscation kosong.");
          return m.reply(output);
      } catch (e) {
          return m.reply(`✕ Gagal melakukan obfuscation: ${e?.message || e}`);
      }
  }
  handler.help = ['encrypt']
  handler.tags = ['tools']
  handler.command = /^(encrypt|enc)$/i
  handler.limit = true
  const __vxDefault = handler
  
  async function Encrypt(query) {
      const obfuscationResult = JavaScriptObfuscator.obfuscate(query, {
          compact: true,
          controlFlowFlattening: true,
          controlFlowFlatteningThreshold: 1,
          numbersToExpressions: true,
          simplify: true,
          stringArrayShuffle: true,
          splitStrings: true,
          stringArrayThreshold: 1,
          sourceMap: false,
          sourceMapMode: "separate",
      })
  
      return obfuscationResult.getObfuscatedCode()
  }
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
