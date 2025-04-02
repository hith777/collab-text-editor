# Real-Time Collaborative Code Editor

A real-time collaborative code editor built with CRDTs (Yjs), WebSockets (Socket.io), React, Node.js, and Redis.

## Features

- **CRDT-based Collaboration**: Conflict-free replicated data types for seamless multi-user editing
- **Real-time Synchronization**: WebSocket-based updates with Redis pub/sub for scalability
- **Time Travel Debugging**: Scrub through document history to see every keystroke
- **Live Cursor Positions**: See other users' cursors in real-time with color coding

## Tech Stack

- **Frontend**: React + TypeScript, Socket.io-client, Yjs
- **Backend**: Node.js + Express + TypeScript, Socket.io, Redis (ioredis)
- **Conflict Resolution**: Yjs (CRDT library)

## Getting Started

### Prerequisites

- Node.js 18+
- Redis server (for pub/sub)

### Installation

```bash
npm run install:all
```

### Development

**Step 1: Start Redis** (if not already running)
```bash
# On macOS with Homebrew
brew services start redis

# Or run Redis directly
redis-server
```

**Step 2: Start the application**

Start both client and server:

```bash
npm run dev
```

Or run separately:

```bash
# Terminal 1: Server
npm run dev:server

# Terminal 2: Client
npm run dev:client
```

### Troubleshooting

**If you see "Connecting..." and it never connects:**

1. **Check if the server is running:**
   ```bash
   # Check if server is responding
   curl http://localhost:3000/health
   
   # Should return: {"status":"ok","timestamp":"..."}
   ```

2. **Start the server if it's not running:**
   ```bash
   npm run dev:server
   ```

3. **Check browser console** for connection errors:
   - Open DevTools (F12 or Cmd+Option+I)
   - Look for `[Socket]` logs
   - Check for any red error messages

4. **Verify ports are available:**
   - Server should be on port 3000
   - Client should be on port 5173
   - Make sure nothing else is using these ports

**Redis is optional** - The app works without Redis, but Redis enables multi-server scaling.

### Testing with Multiple Users

To see real-time collaboration in action:

1. **Start the server** (Redis is optional but recommended)
   ```bash
   npm run dev:server
   ```
   
   You should see:
   ```
   [Server] Server running on http://localhost:3000
   [Server] Socket.io ready for connections
   ```

2. **Open multiple browser windows/tabs** pointing to `http://localhost:5173`:
   - Open 2-3 browser windows (or use incognito/private windows)
   - Each window represents a different user

3. **What you'll see:**
   - **Live Cursors**: Each user's cursor appears as a colored caret with a label
   - **Real-time Editing**: Type in one window and see changes instantly in others
   - **User List**: See all connected users in the top-right corner
   - **Connection Status**: Green dot = connected, yellow = connecting, red = disconnected

4. **Try these scenarios:**
   - Type simultaneously in different windows
   - Edit the same line at the same time (CRDTs handle conflicts automatically)
   - Move your cursor and watch it appear in other users' windows
   - Use Time Travel mode to scrub through document history

5. **Time Travel Feature:**
   - Click the "⏱ Time Travel" button in the header
   - Use the scrubber to navigate through document history
   - Click play to automatically replay all changes
   - See every keystroke that was made

## Project Structure

```
project-5/
├── client/          # React frontend
├── server/          # Node.js backend
└── package.json     # Workspace root
```

