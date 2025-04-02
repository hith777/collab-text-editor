import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Prevent Vite from automatically reloading the page
// This ensures each tab is independent
if (import.meta.hot) {
  import.meta.hot.on('vite:beforeFullReload', (event) => {
    // Prevent full page reloads
    event.preventDefault();
    console.log('[Vite] Prevented automatic page reload');
  });
}

// Prevent browser from reloading other tabs
// Store a unique tab ID to identify this tab
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
sessionStorage.setItem('currentTabId', TAB_ID);

// Listen for storage events (which might trigger reloads)
window.addEventListener('storage', (e) => {
  // Ignore storage events from other tabs
  if (e.key === 'vite:reload' || e.key?.startsWith('vite:')) {
    console.log('[Tab] Ignoring storage event from other tab:', e.key);
    e.stopImmediatePropagation();
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  // StrictMode disabled to prevent double-mounting in dev (causes multiple socket connections)
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

