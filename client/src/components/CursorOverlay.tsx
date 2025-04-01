import { useEffect, useRef } from 'react';
import './CursorOverlay.css';

interface RemoteCursor {
  userId: string;
  position: number;
  color: string;
}

interface CursorOverlayProps {
  text: string;
  cursors: RemoteCursor[];
  textareaRef: React.RefObject<HTMLTextAreaElement>;
}

// Generate a color for a user ID
function getUserColor(userId: string): string {
  const colors = [
    '#FF6B6B', // Red
    '#4ECDC4', // Teal
    '#45B7D1', // Blue
    '#FFA07A', // Light Salmon
    '#98D8C8', // Mint
    '#F7DC6F', // Yellow
    '#BB8FCE', // Purple
    '#85C1E2', // Sky Blue
  ];
  
  // Simple hash function to consistently assign colors
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
}

export default function CursorOverlay({
  text,
  cursors,
  textareaRef,
}: CursorOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    const overlay = overlayRef.current;
    
    if (!textarea || !overlay) return;

    // Sync overlay dimensions with textarea
    const syncDimensions = () => {
      if (!textarea || !overlay) return;
      const textareaRect = textarea.getBoundingClientRect();
      const container = textarea.closest('.editor-container');
      if (container) {
        const containerRect = container.getBoundingClientRect();
        overlay.style.width = `${textareaRect.width}px`;
        overlay.style.height = `${textareaRect.height}px`;
        overlay.style.top = `${textareaRect.top - containerRect.top}px`;
        overlay.style.left = `${textareaRect.left - containerRect.left}px`;
      }
    };

    syncDimensions();
    const interval = setInterval(syncDimensions, 100);
    window.addEventListener('resize', syncDimensions);
    window.addEventListener('scroll', syncDimensions, true);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', syncDimensions);
      window.removeEventListener('scroll', syncDimensions, true);
    };
  }, [textareaRef, text]);

  // Calculate cursor positions
  const getCursorPosition = (position: number) => {
    if (!textareaRef.current) return { top: 0, left: 0 };

    const textarea = textareaRef.current;
    const textBeforeCursor = text.substring(0, position);
    
    // Create a temporary element to measure text width
    const measureDiv = document.createElement('div');
    measureDiv.style.position = 'absolute';
    measureDiv.style.visibility = 'hidden';
    measureDiv.style.whiteSpace = 'pre-wrap';
    measureDiv.style.font = window.getComputedStyle(textarea).font;
    measureDiv.style.padding = window.getComputedStyle(textarea).padding;
    measureDiv.style.width = window.getComputedStyle(textarea).width;
    measureDiv.textContent = textBeforeCursor;
    
    document.body.appendChild(measureDiv);
    
    // Calculate position
    const lines = textBeforeCursor.split('\n');
    const lastLine = lines[lines.length - 1];
    const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight) || 20;
    
    const top = (lines.length - 1) * lineHeight;
    const left = measureDiv.offsetWidth - (measureDiv.scrollWidth - measureDiv.clientWidth);
    
    document.body.removeChild(measureDiv);
    
    return { top, left };
  };

  if (!textareaRef.current) {
    return null;
  }

  return (
    <div ref={overlayRef} className="cursor-overlay">
      {cursors.map((cursor) => {
        const { top, left } = getCursorPosition(cursor.position);
        return (
          <div
            key={cursor.userId}
            className="remote-cursor"
            style={{
              top: `${top}px`,
              left: `${left}px`,
              borderColor: cursor.color,
            }}
          >
            <div
              className="cursor-label"
              style={{ backgroundColor: cursor.color }}
            >
              User {cursor.userId.slice(0, 4)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

