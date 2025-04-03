# Quick Debugging Guide

## 🚀 Quick Start (5 minutes)

1. **Open two browser tabs** to `http://localhost:5173`
2. **Open DevTools** in both tabs (Press `F12` or `Cmd+Option+I`)
3. **Go to Console tab** in Tab 2
4. **Clear the console** (click the 🚫 icon or press `Ctrl+L`)
5. **Refresh Tab 1** (Press `F5` or `Cmd+R`)
6. **Watch Tab 2's console** - you'll see debug messages

## 📋 What to Copy

When you refresh Tab 1, **copy ALL console output from Tab 2** and share it.

Look for messages starting with:
- `[DEBUG] ⚠️` - Warning messages (important!)
- `[DEBUG] 🚨` - Error messages (very important!)

## 🔍 What Each Message Means

### `[DEBUG] ⚠️ BEFOREUNLOAD triggered!`
- **Meaning**: Something is trying to unload the page
- **Action**: Check the stack trace to see what called it

### `[DEBUG] ⚠️ UNLOAD triggered!`
- **Meaning**: Page is actually unloading (refresh is happening)
- **Action**: This confirms a refresh occurred

### `[DEBUG] ⚠️ STORAGE event from other tab`
- **Meaning**: Another tab wrote to localStorage/sessionStorage
- **Action**: Check what key/value was written

### `[DEBUG] ⚠️ POSTMESSAGE reload attempt`
- **Meaning**: A postMessage tried to trigger reload
- **Action**: Check the message data

### `[DEBUG] 🚨 location.reload() called!`
- **Meaning**: Code explicitly called `location.reload()`
- **Action**: Check the stack trace to find the caller

## 📸 Screenshot Alternative

If copying text is hard, take a **screenshot** of Tab 2's console after refreshing Tab 1.

## ✅ Checklist

Before reporting, make sure you have:
- [ ] Opened two tabs
- [ ] Opened DevTools in both
- [ ] Cleared Tab 2's console
- [ ] Refreshed Tab 1
- [ ] Copied/screenshot Tab 2's console output

## 🎯 Expected Output

If everything is working, you should see:
```
[DEBUG] Tab ID: tab-...
[DEBUG] Page loaded at: ...
[DEBUG] Debug logging initialized
```

If refresh is happening, you'll see:
```
[DEBUG] ⚠️ BEFOREUNLOAD triggered!
[DEBUG] ⚠️ UNLOAD triggered!
```

## 🆘 Still Not Working?

If you don't see any debug messages:
1. Check if JavaScript is enabled
2. Check if console is open
3. Try hard refresh (`Ctrl+Shift+R` or `Cmd+Shift+R`)
4. Check browser console for errors

