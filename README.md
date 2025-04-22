# Real-Time Collaborative Code Editor

A real-time collaborative code editor built with React, Node.js, WebSockets, and CRDTs (Conflict-free Replicated Data Types). Multiple users can edit the same document simultaneously with real-time synchronization, cursor tracking, and advanced editing features.

## Features

### Core Collaboration Features

- **Real-Time Text Synchronization**: Multiple users can edit the same document simultaneously with changes synced in real-time using Yjs CRDTs
- **Live Cursor Tracking**: See where other users are typing with colored cursor indicators
- **Text Selection Highlighting**: View other users' text selections with color-coded highlights
- **User List**: See all connected users with persistent user IDs and color assignments
- **Connection Status**: Monitor WebSocket connection status in real-time

### Editing Features

- **Undo/Redo**: Full undo/redo functionality with keyboard shortcuts (Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y)
- **Find and Replace**: 
  - Find text with case-sensitive and whole-word options
  - Navigate between matches with Previous/Next buttons or keyboard shortcuts
  - Replace single matches or replace all matches
  - Keyboard shortcuts: Ctrl+F (Find), Ctrl+H (Find & Replace), F3 (Next), Shift+F3 (Previous)
- **Export/Import**: 
  - Export document as text file (.txt) or markdown (.md)
  - Import text files (.txt, .md, .json)
  - Export disabled when document is empty

### Debugging Features

- **Time Travel Debugging**: Scrub through document history to see how the document evolved over time
  - View all document updates in chronological order
  - Playback controls for stepping through history
  - Useful for debugging and understanding document changes

## Tech Stack

### Frontend
- **React** with TypeScript
- **Vite** for build tooling and development server
- **Yjs** for CRDT-based conflict resolution
- **Socket.io-client** for WebSocket communication

### Backend
- **Node.js** with Express
- **Socket.io** for WebSocket server
- **Yjs** for server-side document management
- **Redis** (optional) for pub/sub messaging across multiple server instances

### Architecture
- **Monorepo** structure with separate client and server packages
- **CRDTs** (Yjs) for automatic conflict resolution without operational transformation
- **WebSocket** for low-latency real-time communication
- **In-memory document store** with history tracking

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Redis (optional, for multi-server deployments)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd project-5
```

2. Install dependencies:
```bash
npm install
```

This will install dependencies for both the client and server packages.

### Running the Application

#### Development Mode

Start both client and server concurrently:
```bash
npm run dev
```

This will:
- Start the server on `http://localhost:3000`
- Start the client development server on `http://localhost:5173`
- Open the client in your browser automatically

#### Manual Start

Alternatively, you can start the client and server separately:

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

### Building for Production

Build both client and server:
```bash
npm run build
```

This will:
- Build the React client to `client/dist`
- Build the TypeScript server to `server/dist`

### Running Production Build

After building, start the production server:
```bash
cd server
npm start
```

The server will serve the built client files and handle WebSocket connections.

## Usage

### Opening the Editor

1. Navigate to `http://localhost:5173` (development) or your production URL
2. The editor will automatically connect to the server
3. Start typing to see your changes sync in real-time

### Testing Multi-User Collaboration

1. Open the application in multiple browser tabs or windows
2. Each tab represents a different user session
3. Type in one tab and see changes appear in other tabs instantly
4. Move your cursor to see cursor positions in other tabs
5. Select text to see selection highlights in other tabs

### Keyboard Shortcuts

- **Ctrl+F** (Cmd+F on Mac): Open Find dialog
- **Ctrl+H** (Cmd+H on Mac): Open Find & Replace dialog
- **F3**: Find next match
- **Shift+F3**: Find previous match
- **Ctrl+Z** (Cmd+Z on Mac): Undo
- **Ctrl+Shift+Z** or **Ctrl+Y** (Cmd+Shift+Z or Cmd+Y on Mac): Redo
- **Escape**: Close Find/Replace panel

### Features Overview

#### Real-Time Collaboration
- All text changes are synchronized across all connected users
- Cursor positions are broadcast and displayed in real-time
- Text selections are highlighted for other users
- User list shows all active participants

#### Find and Replace
- Click the "Find" button in the header or press Ctrl+F
- Type your search query in the Find input
- Use Previous/Next buttons or keyboard shortcuts to navigate matches
- For replace: Press Ctrl+H to open Find & Replace mode
- Enter replacement text and click "Replace" or "Replace All"

#### Export/Import
- Click "Export" button to download the current document as a text file
- Click "Import" button to upload and replace the document content
- Export is disabled when the document is empty

#### Time Travel Debugging
- Click the "Time Travel" button to enter debugging mode
- Use the scrubber to navigate through document history
- Use playback controls to step through updates
- Click the button again to exit and return to live editing

## Project Structure

```
project-5/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── Editor.tsx
│   │   │   ├── CursorOverlay.tsx
│   │   │   ├── SelectionOverlay.tsx
│   │   │   ├── FindReplace.tsx
│   │   │   ├── TimeTravel.tsx
│   │   │   ├── UserList.tsx
│   │   │   └── ConnectionStatus.tsx
│   │   ├── hooks/          # Custom React hooks
│   │   │   ├── useYjs.ts
│   │   │   ├── useCursorTracking.ts
│   │   │   └── useSelectionTracking.ts
│   │   ├── services/       # Services
│   │   │   └── socket.ts
│   │   ├── utils/          # Utility functions
│   │   │   ├── userId.ts
│   │   │   └── export.ts
│   │   └── App.tsx         # Main application component
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── server.ts       # Express and Socket.io server
│   │   ├── yjs/            # Yjs document management
│   │   │   ├── documentStore.ts
│   │   │   ├── syncHandler.ts
│   │   │   └── userSessions.ts
│   │   ├── redis.ts        # Redis pub/sub setup
│   │   └── types.ts        # TypeScript type definitions
│   └── package.json
├── package.json            # Root package.json with workspace config
└── README.md
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory for environment-specific configuration:

```env
# Server port (default: 3000)
PORT=3000

# Redis connection (optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# Client socket URL (default: auto-detect)
VITE_SOCKET_URL=http://localhost:3000
```

### Redis Configuration (Optional)

Redis is optional and the application will work without it. Redis is only needed for:
- Multi-server deployments
- Horizontal scaling across multiple backend instances

If Redis is not available, the application will continue to work using direct Socket.io broadcasting.

## Development

### Code Style

- TypeScript for type safety
- ESLint for code linting
- Consistent code formatting

### Adding New Features

1. Client-side features: Add components in `client/src/components/`
2. Server-side features: Add handlers in `server/src/`
3. Shared types: Define in `server/src/types.ts`

## Troubleshooting

### Connection Issues

- Ensure the server is running on port 3000
- Check browser console for connection errors
- Verify WebSocket connections are not blocked by firewall

### Text Not Syncing

- Check that both client and server are running
- Verify WebSocket connection status indicator
- Check browser console for Yjs sync errors

### Find/Replace Not Working

- Ensure you have text in the editor
- Check browser console for errors
- Verify the Find panel is open and input is focused

## License

This project is open source and available for educational purposes.

## Acknowledgments

- Built with [Yjs](https://github.com/yjs/yjs) for CRDT implementation
- Uses [Socket.io](https://socket.io/) for WebSocket communication
- Inspired by collaborative editing systems like Google Docs
