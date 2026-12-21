/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

async function chatWithApiKey({ message, instruction, imageBuffer, audioBuffer, history }) {
    const { GoogleGenerativeAI } = require('@google/generative-ai')
    const config = require('../../settings')
    const apiKeys = Array.isArray(config.geminiApiKey) ? config.geminiApiKey : [config.geminiApiKey]
    if (!apiKeys.length || !apiKeys[0]) throw new Error('No API key (config.geminiApiKey kosong)')

    const MODELS = ['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.5-flash-lite']

    const contents = []

    if (history.length > 0) {
        for (const h of history.slice(-10)) {
            contents.push({
                role: h.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: h.content }]
            })
        }
    }

    const mediaParts = []
    if (imageBuffer) {
        mediaParts.push({ inlineData: { mimeType: 'image/jpeg', data: imageBuffer.toString('base64') } })
    }
    if (audioBuffer) {
        mediaParts.push({ inlineData: { mimeType: 'audio/ogg', data: audioBuffer.toString('base64') } })
    }

    if (mediaParts.length > 0) {
        contents.push({
            role: 'user',
            parts: [...mediaParts, { text: message }]
        })
    } else {
        contents.push({
            role: 'user',
            parts: [{ text: message }]
        })
    }

    let lastError = null

    for (const apiKey of apiKeys) {
        const genAI = new GoogleGenerativeAI(apiKey)

        for (const modelName of MODELS) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName })
                const result = await model.generateContent({
                    contents,
                    systemInstruction: instruction || undefined,
                    generationConfig: { maxOutputTokens: 4096, temperature: 0.8 }
                })

                const text = result.response.text()
                return { text: text.replace(/\*\*(.+?)\*\*/g, '*$1*'), raw: text, model: modelName }
            } catch (e) {
                console.log(`[GeminiVision] Gagal (key ${apiKey.slice(0, 8)}..., model ${modelName}):`, e.message)
                lastError = e
                const isKeyError = /api.?key.*(invalid|not valid)|permission.?denied|unauthenticated/i.test(e.message)
                if (isKeyError) break
            }
        }
    }

    throw new Error('Semua API key & model gagal: ' + (lastError?.message || 'unknown'))
}

async function chat({ message, instruction = '', imageBuffer = null, audioBuffer = null, history = [] }) {
    try {
        return await chatWithApiKey({ message, instruction, imageBuffer, audioBuffer, history })
    } catch (e) {
        console.log('[GeminiVision] Semua API key gagal:', e.message)
        throw new Error('Gemini API gagal: ' + e.message)
    }
}

module.exports = { chat }