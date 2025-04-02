# Debugging Guide

## Current Issues
1. **Cross-tab refreshes**: When clicking on one tab, both tabs refresh
2. **Text sync not working**: Changes in one tab don't appear in other tabs

## Debugging Steps

### Step 1: Check Server Status
Open terminal and check if server is running:
```bash
# Should see:
[Server] Server running on http://localhost:3000
[Server] Socket.io ready for connections
```

If not running, start it:
```bash
npm run dev:server
```

### Step 2: Check Browser Console (Tab 1)
1. Open DevTools (F12 or Cmd+Option+I)
2. Go to Console tab
3. Look for these logs when you type:

**When you type a character:**
- `[Editor] 📝 User input detected:` - Should appear
- `[Yjs] 🔤 handleInput called:` - Should appear
- `[Yjs] Applying Yjs transaction:` - Should appear
- `[Yjs] ✅ Transaction complete` - Should appear
- `[Yjs] 📥 Yjs text changed:` - Should appear
- `[Yjs] Sending update to server, length: X` - Should appear

**When server receives update:**
- `[Socket] 📥 Received yjs-update` - Should NOT appear (this is echo prevention)

**When other tab receives update:**
- `[Socket] 📥 Received yjs-update` - Should appear
- `[Yjs] Received update from server, length: X` - Should appear
- `[Yjs] 📥 Yjs text changed:` - Should appear

### Step 3: Check Server Console
When you type in Tab 1, you should see:
```
[Server] 📥 Received yjs-update from <socket-id>, length: X
[Server] ✅ Applied update: { beforeLength: X, afterLength: Y, ... }
[Server] 📤 Broadcasting to room document:default, 2 clients
[Server] Broadcasting to 1 other clients: [<other-socket-id>]
[Server] ✅ Broadcasted update to other clients in document:default
```

### Step 4: Check Tab 2 Console
When Tab 1 sends an update, Tab 2 should see:
```
[Socket] 📥 Received yjs-update
[Yjs] Received update from server, length: X
[Yjs] 📥 Yjs text changed: { length: Y, preview: '...' }
[Yjs] ✅ Updating React state with new text
[Editor] Skipping input - external update in progress
```

### Step 5: Verify Connection Status
Both tabs should show:
- **Connection Status**: "Connected" (green dot)
- **User List**: Should show 2 users (one for each tab)

## Common Issues & Fixes

### Issue: "Connecting..." never changes
**Check:**
- Is server running? (Step 1)
- Browser console errors?
- Network tab shows WebSocket connection?

**Fix:**
- Restart server: `npm run dev:server`
- Check if port 3000 is available
- Check if port 5173 is available

### Issue: Text sync not working
**Check:**
- Are you seeing `[Yjs] Sending update to server` in Tab 1?
- Are you seeing `[Server] 📥 Received yjs-update` in server console?
- Are you seeing `[Socket] 📥 Received yjs-update` in Tab 2?

**Possible causes:**
1. Socket not connected - check connection status
2. Not initialized - check if you see `[Yjs] Initialized, current text: ...`
3. Echo prevention blocking - check if updates are being ignored

### Issue: Cross-tab refreshes
**Check:**
- Are both tabs refreshing when you click one?
- Check browser console for HMR messages

**Fix:**
- Vite HMR configuration has been updated
- Try disabling HMR: Add `server: { hmr: false }` to `vite.config.ts` if still happening

## Debugging Checklist

- [ ] Server is running and shows "Socket.io ready for connections"
- [ ] Both tabs show "Connected" status
- [ ] Both tabs show 2 users in user list
- [ ] When typing in Tab 1, I see `[Editor] 📝 User input detected` in Tab 1 console
- [ ] When typing in Tab 1, I see `[Yjs] Sending update to server` in Tab 1 console
- [ ] When typing in Tab 1, I see `[Server] 📥 Received yjs-update` in server console
- [ ] When typing in Tab 1, I see `[Socket] 📥 Received yjs-update` in Tab 2 console
- [ ] When typing in Tab 1, text appears in Tab 2 editor

## Next Steps
If text sync still doesn't work after checking all above:
1. Copy all console logs from both tabs
2. Copy server console logs
3. Share the logs so we can identify the issue

