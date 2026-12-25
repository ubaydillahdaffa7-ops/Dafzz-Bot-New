import { WebSocket, WebSocketServer } from 'ws'

const rooms = new Map()
const PORT = Math.max(1, Number(process.env.GAME_WS_PORT || 3017))
const PATH = process.env.GAME_WS_PATH || '/dafpark'
const MAX_PLAYERS = 4
const randomCode = () => {
  let code
  do { code = String(100 + Math.floor(Math.random() * 900)) } while (rooms.has(code))
  return code
}
const send = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data))
}
function snapshot(room) {
  return Object.fromEntries([...room.players].map(([id, p]) => [id, {
    id, name: p.name, x: p.x, y: p.y, face: p.face, emoji: p.emoji
  }]))
}
function broadcast(room, data) {
  const packet = JSON.stringify(data)
  for (const ws of room.clients) if (ws.readyState === WebSocket.OPEN) ws.send(packet)
}
export function startGameServer() {
  if (globalThis.__dafParkServer) return globalThis.__dafParkServer
  const wss = new WebSocketServer({ port: PORT, path: PATH, perMessageDeflate: false, maxPayload: 4096 })
  wss.on('connection', (ws) => {
    let roomCode = '', playerId = ''
    ws.on('message', (raw) => {
      let data
      try { data = JSON.parse(raw.toString()) } catch { return }
      if (!data || typeof data.type !== 'string') return
      if (data.type === 'create' || data.type === 'join') {
        if (roomCode) return
        let room
        if (data.type === 'create') {
          roomCode = randomCode()
          room = { players: new Map(), clients: new Set(), updatedAt: Date.now() }
          rooms.set(roomCode, room)
        } else {
          roomCode = String(data.room || '').replace(/\D/g, '').slice(0, 3)
          room = rooms.get(roomCode)
          if (!room) { send(ws, { type: 'error', message: 'Room tidak ditemukan.' }); roomCode = ''; return }
        }
        if (room.players.size >= MAX_PLAYERS) { send(ws, { type: 'error', message: 'Room sudah penuh.' }); roomCode = ''; return }
        playerId = Math.random().toString(36).slice(2, 10)
        room.players.set(playerId, {
          name: String(data.name || 'Pemain').slice(0, 16),
          x: 100 + room.players.size * 90, y: 610, face: 1, emoji: ''
        })
        room.clients.add(ws)
        ws.__dafRoom = roomCode
        ws.__dafPlayer = playerId
        send(ws, { type: 'joined', room: roomCode, playerId, players: snapshot(room), maxPlayers: MAX_PLAYERS })
        broadcast(room, { type: 'state', players: snapshot(room) })
        return
      }
      const room = rooms.get(roomCode)
      const player = room?.players.get(playerId)
      if (!room || !player) return
      if (data.type === 'state') {
        player.x = Math.max(20, Math.min(880, Number(data.x) || player.x))
        player.y = Math.max(20, Math.min(680, Number(data.y) || player.y))
        player.face = data.face < 0 ? -1 : 1
        room.updatedAt = Date.now()
        broadcast(room, { type: 'state', players: snapshot(room) })
      } else if (data.type === 'emoji' || data.type === 'action') {
        broadcast(room, { type: data.type, playerId, action: String(data.action || '').slice(0, 16), emoji: String(data.emoji || '').slice(0, 8) })
      } else if (data.type === 'chat') {
        broadcast(room, { type: 'chat', name: player.name, text: String(data.text || '').slice(0, 100) })
      }
    })
    ws.on('close', () => {
      const room = rooms.get(roomCode)
      if (!room || !playerId) return
      room.players.delete(playerId)
      room.clients.delete(ws)
      if (!room.players.size) rooms.delete(roomCode)
      else broadcast(room, { type: 'state', players: snapshot(room) })
    })
  })
  wss.on('listening', () => console.log('[DAF PARK] WebSocket room server listening on', PORT, PATH))
  wss.on('error', (err) => console.error('[DAF PARK] WebSocket server error:', err.message))
  const cleanup = setInterval(() => {
    const now = Date.now()
    for (const [code, room] of rooms) if (!room.players.size || now - room.updatedAt > 3 * 60 * 60 * 1000) rooms.delete(code)
  }, 10 * 60 * 1000)
  cleanup.unref()
  globalThis.__dafParkServer = wss
  return wss
}
