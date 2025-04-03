import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// ============================================
// DEBUG: Track what's causing refreshes
// ============================================
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
console.log(`[DEBUG] Tab ID: ${TAB_ID}`);
console.log(`[DEBUG] Page loaded at: ${new Date().toISOString()}`);

// Track page visibility changes
document.addEventListener('visibilitychange', () => {
  console.log(`[DEBUG] Visibility changed: ${document.visibilityState}`);
});

// Track focus changes
window.addEventListener('focus', () => {
  console.log(`[DEBUG] Window focused`);
});
window.addEventListener('blur', () => {
  console.log(`[DEBUG] Window blurred`);
});

// Track beforeunload (page is about to unload)
let unloadTriggered = false;
window.addEventListener('beforeunload', (e) => {
  if (!unloadTriggered) {
    unloadTriggered = true;
    console.warn(`[DEBUG] ⚠️ BEFOREUNLOAD triggered!`);
    console.warn(`[DEBUG] Stack trace:`, new Error().stack);
    // Log what might have triggered it
    console.warn(`[DEBUG] document.visibilityState:`, document.visibilityState);
    console.warn(`[DEBUG] document.hasFocus():`, document.hasFocus());
  }
}, { capture: true });

// Track unload (page is unloading)
window.addEventListener('unload', () => {
  console.warn(`[DEBUG] ⚠️ UNLOAD triggered!`);
}, { capture: true });

// Track pagehide (page is being hidden)
window.addEventListener('pagehide', (e) => {
  console.warn(`[DEBUG] ⚠️ PAGEHIDE triggered!`, e.persisted ? '(persisted)' : '(not persisted)');
}, { capture: true });

// Track pageshow (page is being shown)
window.addEventListener('pageshow', (e) => {
  console.log(`[DEBUG] PAGESHOW triggered!`, e.persisted ? '(from cache)' : '(fresh load)');
}, { capture: true });

// Prevent Vite from automatically reloading the page
if (import.meta.hot) {
  console.log(`[DEBUG] Vite HMR is available - blocking all reload events`);
  
  // Block all possible Vite reload events
  const blockReload = (event: any) => {
    console.warn(`[DEBUG] ⚠️ Vite reload event blocked:`, event.type || 'unknown');
    if (event.preventDefault) event.preventDefault();
    if (event.stopPropagation) event.stopPropagation();
    return false;
  };
  
  import.meta.hot.on('vite:beforeFullReload', blockReload);
  import.meta.hot.on('vite:beforeUpdate', blockReload);
  import.meta.hot.on('vite:error', blockReload);
  
  import.meta.hot.on('vite:hmr', (event) => {
    console.log(`[DEBUG] Vite HMR event (blocked):`, event);
    // Block HMR updates
    return false;
  });
  
  // Completely disable HMR
  import.meta.hot.dispose(() => {
    console.log(`[DEBUG] Vite HMR dispose called`);
  });
  
  // Override the accept method to prevent updates
  if (import.meta.hot.accept) {
    const originalAccept = import.meta.hot.accept;
    import.meta.hot.accept = () => {
      console.log(`[DEBUG] Blocked HMR accept call`);
      return () => {};
    };
  }
} else {
  console.log(`[DEBUG] Vite HMR is NOT available`);
}

// Store a unique tab ID to identify this tab
sessionStorage.setItem('currentTabId', TAB_ID);
console.log(`[DEBUG] Stored tab ID in sessionStorage`);

// Listen for storage events (which might trigger reloads)
// Block ALL storage events to prevent cross-tab communication
window.addEventListener('storage', (e) => {
  console.warn(`[DEBUG] ⚠️ STORAGE event from other tab:`, {
    key: e.key,
    oldValue: e.oldValue,
    newValue: e.newValue,
    url: e.url,
  });
  // Ignore ALL storage events from other tabs - block completely
  e.stopImmediatePropagation();
  e.preventDefault();
  e.stopPropagation();
  return false;
}, true); // Use capture phase to intercept early

// Also block on the window object
window.addEventListener('storage', (e) => {
  e.stopImmediatePropagation();
  e.preventDefault();
  return false;
}, false);

// Block any attempts to reload via postMessage
window.addEventListener('message', (e) => {
  // Block ALL postMessages that might trigger reloads
  const blockedTypes = ['vite:reload', 'vite:full-reload', 'reload', 'refresh', 'hmr'];
  const messageType = e.data?.type || e.data?.event || '';
  if (blockedTypes.some(type => messageType.includes(type))) {
    console.warn(`[DEBUG] ⚠️ POSTMESSAGE reload attempt blocked:`, e.data);
    e.stopImmediatePropagation();
    e.preventDefault();
    return false;
  }
}, true);

// Try to track location.reload calls (may not work in all browsers)
// Note: This might fail in some browsers, that's okay
try {
  const originalReload = window.location.reload;
  (window.location as any).reload = function(...args: any[]) {
    console.error(`[DEBUG] 🚨 location.reload() called!`);
    console.error(`[DEBUG] Stack trace:`, new Error().stack);
    return originalReload.apply(window.location, args);
  };
} catch (e) {
  // This is expected to fail in some browsers - location.reload is read-only
  console.log(`[DEBUG] Note: Could not override location.reload (this is normal)`);
}

console.log(`[DEBUG] Debug logging initialized`);

ReactDOM.createRoot(document.getElementById('root')!).render(
  // StrictMode disabled to prevent double-mounting in dev (causes multiple socket connections)
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

