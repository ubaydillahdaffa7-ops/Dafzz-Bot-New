export async function fetchMp3(rawUrl, { maxSec = 0, bitrate = '128k' } = {}) {
  const info = await downloadYouTubeAudioFile(rawUrl)
  const actualDuration = Number(info.durationSec) || 0
  if (maxSec > 0 && actualDuration > maxSec) {
    removeTempFile(info.filePath)
    const error = new Error(`Durasi lagu ${clock(actualDuration)} melebihi batas ${clock(maxSec)} untuk fitur ini.`)
    error.reason = 'duration_exceeded'
    throw error
  }

  let mp3Path

  try {