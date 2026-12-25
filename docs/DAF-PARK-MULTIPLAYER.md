# DAF PARK multiplayer setup

DAF PARK is loaded by the bot as an AIRich HTML game. The room server starts from `index.js` and uses the existing `ws` dependency.

## Environment

Set these variables in the same environment that runs the bot:

```env
GAME_WS_PORT=3017
GAME_WS_PATH=/dafpark
GAME_WS_URL=wss://YOUR-GAME-DOMAIN/dafpark
```

- `GAME_WS_PORT` is the local TCP port for the room server. Allocate this port in the panel.
- `GAME_WS_PATH` is the WebSocket endpoint path.
- `GAME_WS_URL` is the public **WSS** URL embedded into the AIRich game page.

The game server speaks plain WebSocket on its allocated local port. Put it behind a TLS-terminating reverse proxy (for example, an existing panel ingress / reverse proxy) that forwards WebSocket Upgrade requests to `127.0.0.1:3017/dafpark`. The public endpoint must be `wss://`; do not use `ws://` from the HTTPS game page.

## Room behavior

- Create Room generates a free 3-digit room code automatically.
- Join Room accepts that code.
- Up to four players can join one room.
- Player position, emoji, action and chat events are relayed to other room members.
- Empty rooms are removed when the last player disconnects.

The room service and HTML client are separate from the WhatsApp pairing/session state. No WhatsApp session files are read or changed by the game server.
