# Debugging Cross-Tab Refresh Issue

## Step-by-Step Debugging Guide

### Step 1: Add Debug Logging

We'll add comprehensive logging to track what's causing refreshes.

### Step 2: Check Browser Console

1. Open **two browser tabs** to `http://localhost:5173`
2. Open **DevTools** in both tabs (F12 or Cmd+Option+I)
3. Go to **Console** tab in both
4. Look for any messages when you refresh one tab

### Step 3: Check What's Triggering Refresh

When you refresh Tab 1, watch Tab 2's console for:
- `[Tab]` messages
- `[Vite]` messages
- Any error messages
- Network activity

### Step 4: Check Network Tab

1. Open **Network** tab in DevTools
2. Filter by **WS** (WebSocket) or **Fetch/XHR**
3. Refresh Tab 1
4. See if Tab 2 shows any new network requests

### Step 5: Check Application Tab (Storage)

1. Open **Application** tab (Chrome) or **Storage** tab (Firefox)
2. Go to **Local Storage** → `http://localhost:5173`
3. Watch for changes when you refresh Tab 1
4. Check **Session Storage** as well

### Step 6: Check Sources Tab

1. Open **Sources** tab
2. Set breakpoints on:
   - `window.location.reload`
   - `location.reload`
   - Any reload-related code

### Step 7: Check for Service Workers

1. Go to **Application** tab → **Service Workers**
2. See if any service workers are registered
3. Unregister them if found

### Step 8: Check Browser Extensions

1. Try in **Incognito/Private mode** (disables extensions)
2. If it works in incognito, an extension is causing it

### Step 9: Check Vite Dev Server Logs

Watch the terminal where `npm run dev` is running:
- Look for file change notifications
- Look for HMR messages
- Look for any reload triggers

## Common Causes

1. **Browser Sync**: Some browsers sync tabs
2. **Extensions**: Ad blockers, dev tools extensions
3. **Service Workers**: Cached service workers
4. **Vite HMR**: Still active despite being disabled
5. **Storage Events**: Cross-tab storage events
6. **PostMessage**: Messages between tabs

## What to Look For

When Tab 1 refreshes, check Tab 2 for:
- ✅ Does the page actually reload? (URL changes, content reloads)
- ✅ Does only the React app re-render? (content flashes but URL stays same)
- ✅ Are there console errors?
- ✅ Are there network requests?
- ✅ Does the socket reconnect?

## Next Steps

After gathering this information, we can:
1. Identify the exact trigger
2. Add specific fixes for that trigger
3. Test the fix

