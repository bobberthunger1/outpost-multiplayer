# OUTPOST Multiplayer (4-player FFA prototype)

## Files
- `OUTPOST_Multiplayer.html` — browser game client
- `server.js` — WebSocket room server
- `package.json` — Node.js dependency and start script

## Run locally
1. Install Node.js (LTS).
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open `OUTPOST_Multiplayer.html` in a browser.
6. Leave the server URL as `ws://localhost:8080`, choose a name, and click CREATE ROOM.
7. Friends on the same computer/network can enter your room code and connect using your host's LAN IP and port 8080.

## Let friends join over the internet
The server must be deployed to a public Node.js host that supports long-lived WebSocket connections. Use the host's secure WebSocket URL (`wss://...`) in the game's Server URL field. Do not use `localhost` for friends connecting from other homes. The itch.io static HTML upload alone cannot host this server.

## Prototype notes
- Maximum 4 players per room, private six-character room codes, FFA.
- Player movement is synchronized; shots are checked by the server against simple player hit spheres; kills/deaths and respawns are shared.
- This is an early prototype: it does not yet include robust anti-cheat, lag compensation, obstacle-aware server hit checks, or production-grade reconnection.
- Host the HTML and WebSocket server over HTTPS/WSS for public play.
