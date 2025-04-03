# Step-by-Step Debugging Instructions

## Quick Start

1. **Open two browser tabs** to `http://localhost:5173`
2. **Open DevTools** in both tabs (F12)
3. **Go to Console tab** in both
4. **Refresh Tab 1** and watch Tab 2's console

## What to Look For

### In Tab 2's Console (when you refresh Tab 1):

Look for these messages:

1. **`[DEBUG] ⚠️ BEFOREUNLOAD triggered!`**
   - This means something is trying to unload the page
   - Check the stack trace to see what called it

2. **`[DEBUG] ⚠️ UNLOAD triggered!`**
   - Page is actually unloading
   - This confirms a refresh is happening

3. **`[DEBUG] ⚠️ STORAGE event from other tab`**
   - Another tab is writing to storage
   - Check what key/value is being written

4. **`[DEBUG] ⚠️ POSTMESSAGE reload attempt`**
   - A postMessage is trying to trigger a reload
   - Check the message data

5. **`[DEBUG] 🚨 location.reload() called!`**
   - Something is calling location.reload()
   - Check the stack trace

6. **`[DEBUG] 🚨 location.href set to:`**
   - Something is trying to change the URL
   - Check the stack trace

## Step-by-Step Process

### Step 1: Check Console Logs

1. Open Tab 1 and Tab 2
2. Clear console in both tabs
3. Refresh Tab 1
4. **Copy all console output from Tab 2**
5. Share the output

### Step 2: Check Network Tab

1. Open **Network** tab in Tab 2
2. Clear network log
3. Refresh Tab 1
4. **Check if Tab 2 shows any new requests**
5. Look for:
   - WebSocket reconnections
   - Fetch/XHR requests
   - Document reloads

### Step 3: Check Application Tab

1. Open **Application** tab (Chrome) or **Storage** tab (Firefox)
2. Go to **Local Storage** → `http://localhost:5173`
3. **Watch the storage** while refreshing Tab 1
4. Note any changes

### Step 4: Check Sources Tab

1. Open **Sources** tab
2. Press `Ctrl+Shift+F` (Windows) or `Cmd+Option+F` (Mac)
3. Search for: `location.reload`
4. See if any code is calling it

### Step 5: Test in Incognito

1. Open **Incognito/Private window**
2. Open two tabs to `http://localhost:5173`
3. Test if refresh issue still happens
4. If it works in incognito, an extension is causing it

## What to Report

When reporting the issue, include:

1. **Console output from Tab 2** (when Tab 1 is refreshed)
2. **Browser name and version**
3. **Whether it happens in incognito mode**
4. **Any browser extensions you have**
5. **Network tab screenshot** (if there are requests)

## Common Findings

### Finding 1: "BEFOREUNLOAD triggered"
- **Cause**: Something is explicitly unloading the page
- **Fix**: Check stack trace to find the caller

### Finding 2: "STORAGE event"
- **Cause**: Another tab is writing to storage
- **Fix**: Block that specific storage key

### Finding 3: "POSTMESSAGE reload"
- **Cause**: Vite or another script is sending reload messages
- **Fix**: Block those specific message types

### Finding 4: "location.reload() called"
- **Cause**: Code is explicitly calling reload
- **Fix**: Find and remove/block that code

### Finding 5: No debug messages but page refreshes
- **Cause**: Browser-level refresh (not JavaScript)
- **Fix**: Check browser settings, extensions, or service workers

## Next Steps

After gathering the debug information:

1. Share the console output
2. We'll identify the exact trigger
3. We'll add a targeted fix
4. Test the fix

