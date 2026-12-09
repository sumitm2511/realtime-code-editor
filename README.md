# CodeSync — Real-Time Collaborative Code Editor

A real-time collaborative code editor where multiple people can write code together in the same room, see each other's cursors live, and never overwrite each other's work.

**🔗 Live demo:** https://realtime-code-editor-frontend.onrender.com

![Live cursors](docs/live-cursors.png)

## Features

- **Conflict-free collaborative editing:** built on [Yjs](https://yjs.dev), a CRDT library. Only small changes are sent over the network, and edits from different users always merge the same way on every screen, even when two people type at the same time.
- **Live multi-user cursors:** see where everyone is typing. Each user has a name label and a colour that matches their avatar.
- **Rooms:** create a room with one click and share the room ID or invite link. A late joiner gets the latest code instantly.
- **Synced language selector:** syntax highlighting for 12 languages (JavaScript, TypeScript, Python, Java, C, C++, C#, Go, Rust, HTML, CSS, SQL), shared by everyone in the room.
- **Survives refreshes:** refreshing the page keeps you in the room, with your name and the code.
- **Presence:** a live list of connected users, with join and leave notifications.

![Language selector](docs/language-selector.png)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, CodeMirror 5, react-hot-toast |
| Real-time sync | Yjs (CRDT), y-codemirror, y-protocols (awareness) |
| Transport | Socket.IO (WebSockets) |
| Backend | Node.js, Express 5 |
| Hosting | Render |

## How it works

```mermaid
sequenceDiagram
    participant A as Alice (browser)
    participant S as Server (Express + Socket.IO)
    participant B as Bob (browser)

    A->>S: join(roomId, "alice")
    S-->>A: yjs-sync (room's full document)
    B->>S: join(roomId, "bob")
    S-->>A: joined (client list)
    S-->>B: joined (client list) + yjs-sync
    A->>S: yjs-update (small change, e.g. "insert 'x' at 42")
    S->>S: apply update to the room's Y.Doc
    S-->>B: yjs-update
    B->>S: awareness-update (cursor position)
    S-->>A: awareness-update
```

- Each room has one shared **Yjs document**, holding the code (`Y.Text`) and room settings such as the language (`Y.Map`). The server keeps a copy of every room's document, so new users load the current state from the server.
- **Awareness** (name, colour, cursor position) is short-lived data. The server doesn't store it; it only passes it on to the rest of the room.
- The frontend and backend are served from the same Express server in production.

## Project structure

```
├── server.js                    # Express + Socket.IO server, keeps one Yjs doc per room
├── src/
│   ├── Actions.js               # Socket event names shared by client and server
│   ├── socket.js                # Socket.IO client setup
│   ├── session.js               # Remembers the username per tab (sessionStorage)
│   ├── languages.js             # Supported languages -> CodeMirror modes
│   ├── userColor.js             # Fixed colour per username
│   ├── pages/
│   │   ├── Home.js              # Create or join a room
│   │   └── EditorPage.js        # Room page: sidebar, socket, presence
│   └── components/
│       ├── Editor.js            # CodeMirror + Yjs binding, cursors, language sync
│       ├── Client.js            # User avatar in the sidebar
│       ├── LanguageSelector.js  # Language dropdown
│       └── RemoteCursors.css    # Styles for other users' cursors
```

## Running locally

**Requirements:** Node.js 18 or newer.

```bash
git clone https://github.com/sumitm2511/realtime-code-editor.git
cd realtime-code-editor
npm install
```

Create a `.env` file in the project root:

```
REACT_APP_BACKEND_URL=http://localhost:5000
```

Start the backend and the frontend in two terminals:

```bash
npm run server:dev     # backend on http://localhost:5000
npm run start:front    # frontend on http://localhost:3000
```

Open `http://localhost:3000` in two tabs, create a room in one, and join it from the other.

### Production build

```bash
npm run build          # builds the React app into /build
npm run server:prod    # serves the app and the WebSocket server on one port
```

When the frontend is served by the same server, `REACT_APP_BACKEND_URL` can be left unset.

## Roadmap

- [ ] Save rooms to a database, so code survives server restarts
- [ ] "Reconnecting…" banner instead of leaving the room on a network error
- [ ] Run code in the browser (Judge0)
- [ ] Copy invite link and download code buttons
- [ ] Chat panel
- [ ] Per-user undo and redo

## Author

Built by [sumit](https://github.com/sumitm2511).