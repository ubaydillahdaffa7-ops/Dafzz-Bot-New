'use strict'

const ENDPOINTS = {
  instagram: 'instagram',
  tiktok: 'tiktok',
  threads: 'threads',
  twitter: 'twitter'
}

function isAllowedHost(host, platform) {
  const rules = {
    instagram: /(^|\.)instagram\.com$/i,
    tiktok: /(^|\.)(tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)$/i,
    threads: /(^|\.)(threads\.net|threads\.com)$/i,
    twitter: /(^|\.)(x\.com|twitter\.com)$/i
  }
  return rules[platform]?.test(host) || false
}

async function parseEasyDown(input, platform) {
  const token = process.env.EASYDOWN_API_TOKEN || process.env.EASYDOWN_API_KEY
  if (!token) throw new Error('EASYDOWN_API_TOKEN belum diisi pada Environment Pterodactyl.')

  const endpointPlatform = ENDPOINTS[platform]
  if (!endpointPlatform) throw new Error('Platform EasyDown tidak didukung.')

  let parsed
  try { parsed = new URL(String(input || '').trim()) } catch {
    throw new Error('URL tidak valid.')
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !isAllowedHost(parsed.hostname, platform)) {
    throw new Error('Gunakan tautan HTTPS publik dari platform yang sesuai.')
  }

  const response = await fetch('https://api.easydown.org/api/v1/platforms/' + endpointPlatform + '/parse', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ url: parsed.href }),
    signal: AbortSignal.timeout(45000)
  })

  let payload
  try { payload = await response.json() } catch {
    throw new Error('EasyDown mengirim respons yang bukan JSON (HTTP ' + response.status + ').')
  }

  if (!response.ok || (payload.status && Number(payload.status) >= 400)) {
    const message = payload.message || payload.msg || payload.error || payload.detail
    throw new Error('EasyDown HTTP ' + response.status + (message ? ': ' + String(message).slice(0, 220) : ''))
  }

  const media = payload?.data?.media
  if (!media || typeof media !== 'object') {
    throw new Error(payload?.msg || payload?.message || 'Respons EasyDown tidak berisi data media.')
  }

  return {
    media,
    platformData: payload.data.platformData || {},
    creditsCharged: response.headers.get('x-credits-charged'),
    creditsRemaining: response.headers.get('x-credits-remaining')
  }
}

module.exports = parseEasyDown
