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

## Project Structure

```
project-5/
├── client/          # React frontend
├── server/          # Node.js backend
└── package.json     # Workspace root
```

