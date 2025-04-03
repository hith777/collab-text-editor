# Troubleshooting: "Nothing is Loading"

## Quick Checks

### 1. Is the server running?
Check your terminal where you ran `npm run dev`. You should see:
```
[Server] Server running on http://localhost:3000
[Server] Socket.io ready for connections
```

If not, start it:
```bash
npm run dev
```

### 2. Check browser console
1. Open `http://localhost:5173` in your browser
2. Press `F12` to open DevTools
3. Go to **Console** tab
4. Look for **red error messages**

### 3. Common Errors

#### Error: "Cannot read property of undefined"
- **Fix**: The debug code might be interfering
- **Solution**: See "Disable Debug Code" below

#### Error: "Failed to fetch" or "Network error"
- **Fix**: Server isn't running or wrong port
- **Solution**: Make sure server is on port 3000

#### White screen / blank page
- **Fix**: JavaScript error preventing React from rendering
- **Solution**: Check console for errors

## Disable Debug Code (If Causing Issues)

If the debug code is causing problems, we can temporarily disable it:

1. Open `client/src/main.tsx`
2. Comment out the debug section (lines 7-114)
3. Keep only the React render code

Or tell me and I'll create a version without debug code.

## Check Network Tab

1. Open DevTools → **Network** tab
2. Refresh the page
3. Look for:
   - **Red requests** (failed)
   - **404 errors**
   - **CORS errors**

## Check if Vite is Running

In your terminal, you should see:
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
```

If you don't see this, the client isn't running.

## Quick Fix: Restart Everything

1. **Stop everything** (Ctrl+C in terminal)
2. **Clear browser cache** (Ctrl+Shift+Delete)
3. **Restart**:
   ```bash
   npm run dev
   ```
4. **Hard refresh browser** (Ctrl+Shift+R or Cmd+Shift+R)

## What to Share

If it's still not working, share:
1. **Browser console errors** (screenshot or copy text)
2. **Terminal output** (what you see when running `npm run dev`)
3. **What you see** (blank page? error message? loading forever?)

