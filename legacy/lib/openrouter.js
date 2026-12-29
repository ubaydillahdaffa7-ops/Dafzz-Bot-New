"use strict"

// Shared OpenRouter client for DAFZZ Bot. Credentials stay in the panel environment.
const API_URL = "https://openrouter.ai/api/v1/chat/completions"

function extractContent(content) {
  if (typeof content === "string") return content.trim()
  if (Array.isArray(content)) return content.map((part) => typeof part?.text === "string" ? part.text : "").filter(Boolean).join("\n").trim()
  return ""
}

async function openRouterChat(prompt, options = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) throw new Error("OPENROUTER_API_KEY belum diatur pada environment panel.")
  const input = String(prompt ?? "").trim()
  if (!input) throw new Error("Prompt tidak boleh kosong.")
  const model = options.model || process.env.OPENROUTER_MODEL || "openrouter/free"
  const messages = []
  if (options.systemPrompt) messages.push({ role: "system", content: String(options.systemPrompt) })
  messages.push({ role: "user", content: input })
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), Number(options.timeout) || 60000)
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature: Number.isFinite(options.temperature) ? options.temperature : 0.7, max_tokens: Number(options.maxTokens) || 1800 }),
      signal: controller.signal
    })
    let data
    try { data = await response.json() } catch { throw new Error("OpenRouter mengirim respons non-JSON (HTTP " + response.status + ").") }
    if (!response.ok) {
      const detail = data?.error?.message || data?.message || data?.error || ("HTTP " + response.status)
      throw new Error("OpenRouter: " + String(detail))
    }
    const answer = extractContent(data?.choices?.[0]?.message?.content)
    if (!answer) throw new Error("Model OpenRouter tidak mengembalikan teks jawaban.")
    return answer
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("OpenRouter timeout. Coba lagi.")
    throw error
  } finally { clearTimeout(timeout) }
}

module.exports = openRouterChat
