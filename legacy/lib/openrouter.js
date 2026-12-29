"use strict"

const API_URL = "https://openrouter.ai/api/v1/chat/completions"

function extractContent(content) {
  if (typeof content === "string") return content.trim()
  if (Array.isArray(content)) return content.map((part) => typeof part?.text === "string" ? part.text : "").filter(Boolean).join("\n").trim()
  return ""
}

function getModels(options, hasImage) {
  const configured = hasImage
    ? (process.env.OPENROUTER_VISION_MODELS || process.env.OPENROUTER_VISION_MODEL || process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL)
    : (process.env.OPENROUTER_MODELS || process.env.OPENROUTER_MODEL)
  const values = options.model ? [options.model] : String(configured || "openrouter/free").split(",")
  const models = [...new Set(values.map((v) => String(v).trim()).filter(Boolean))]
  if (!models.length) models.push("openrouter/free")
  return models
}

async function openRouterChat(prompt, options = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error("OPENROUTER_API_KEY belum diatur pada environment panel.")
  const input = String(prompt ?? "").trim()
  if (!input && !options.imageData) throw new Error("Prompt tidak boleh kosong.")
  const messages = []
  if (options.systemPrompt) messages.push({ role: "system", content: String(options.systemPrompt) })
  let userContent = input
  if (options.imageData) {
    const imageBuffer = Buffer.isBuffer(options.imageData) ? options.imageData : Buffer.from(options.imageData)
    if (!imageBuffer.length) throw new Error("Data gambar kosong.")
    const maxImageBytes = Number(options.maxImageBytes) || 10 * 1024 * 1024
    if (imageBuffer.length > maxImageBytes) throw new Error("Ukuran gambar terlalu besar. Maksimal " + Math.round(maxImageBytes / 1024 / 1024) + " MB.")
    const mimeType = String(options.imageMimeType || "image/jpeg").toLowerCase()
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(mimeType)) throw new Error("Format gambar tidak didukung: " + mimeType)
    userContent = [
      { type: "text", text: input || "Jelaskan gambar ini secara mendalam." },
      { type: "image_url", image_url: { url: "data:" + mimeType + ";base64," + imageBuffer.toString("base64") } }
    ]
  }
  messages.push({ role: "user", content: userContent })
  const errors = []
  for (const model of getModels(options, Boolean(options.imageData))) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), Number(options.timeout) || 60000)
    try {
      const headers = {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "X-Title": "DAFZZ Bot"
      }
      if (process.env.OPENROUTER_HTTP_REFERER) headers["HTTP-Referer"] = process.env.OPENROUTER_HTTP_REFERER
      const response = await fetch(API_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          messages,
          temperature: Number.isFinite(options.temperature) ? options.temperature : 0.7,
          max_tokens: Number(options.maxTokens) || 1800
        }),
        signal: controller.signal
      })
      let data
      try { data = await response.json() } catch { throw new Error("Respons non-JSON (HTTP " + response.status + ").") }
      if (!response.ok) throw new Error(String(data?.error?.message || data?.message || data?.error || ("HTTP " + response.status)))
      const answer = extractContent(data?.choices?.[0]?.message?.content)
      if (!answer) throw new Error("Model tidak mengembalikan teks jawaban.")
      return answer
    } catch (error) {
      errors.push(model + ": " + (error?.name === "AbortError" ? "timeout" : error.message))
    } finally {
      clearTimeout(timeout)
    }
  }
  throw new Error("Semua model OpenRouter gagal: " + errors.join(" | "))
}

module.exports = openRouterChat