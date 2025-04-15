import { useEffect, useRef } from 'react';
import './SelectionOverlay.css';

interface RemoteSelection {
  userId: string;
  start: number;
  end: number;
  color: string;
}

interface SelectionOverlayProps {
  text: string;
  selections: RemoteSelection[];
  textareaRef: React.RefObject<HTMLTextAreaElement>;
}

// Generate a color for a user ID (same as CursorOverlay)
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
  
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
}

export default function SelectionOverlay({
  text,
  selections,
  textareaRef,
}: SelectionOverlayProps) {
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

  // Calculate selection position and dimensions
  const getSelectionRect = (start: number, end: number) => {
    if (!textareaRef.current || start < 0 || end < 0 || start > end) return null;

    const textarea = textareaRef.current;
    const textBeforeStart = text.substring(0, Math.min(start, text.length));
    const textBeforeEnd = text.substring(0, Math.min(end, text.length));
    
    // Create a temporary element to measure text width
    const measureDiv = document.createElement('div');
    measureDiv.style.position = 'absolute';
    measureDiv.style.visibility = 'hidden';
    measureDiv.style.whiteSpace = 'pre-wrap';
    measureDiv.style.font = window.getComputedStyle(textarea).font;
    measureDiv.style.padding = window.getComputedStyle(textarea).padding;
    measureDiv.style.width = window.getComputedStyle(textarea).width;
    measureDiv.style.boxSizing = 'border-box';
    
    document.body.appendChild(measureDiv);
    
    // Calculate start position
    measureDiv.textContent = textBeforeStart;
    const startLines = textBeforeStart.split('\n');
    const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight) || 20;
    const paddingTop = parseFloat(window.getComputedStyle(textarea).paddingTop) || 0;
    const paddingLeft = parseFloat(window.getComputedStyle(textarea).paddingLeft) || 0;
    
    const startTop = (startLines.length - 1) * lineHeight + paddingTop;
    const lastLineBeforeStart = startLines[startLines.length - 1] || '';
    measureDiv.textContent = lastLineBeforeStart;
    const startLeft = measureDiv.offsetWidth + paddingLeft;
    
    // Calculate end position
    measureDiv.textContent = textBeforeEnd;
    const endLines = textBeforeEnd.split('\n');
    const endTop = (endLines.length - 1) * lineHeight + paddingTop;
    const lastLineBeforeEnd = endLines[endLines.length - 1] || '';
    measureDiv.textContent = lastLineBeforeEnd;
    const endLeft = measureDiv.offsetWidth + paddingLeft;
    
    document.body.removeChild(measureDiv);
    
    // Handle multi-line selections
    if (startLines.length === endLines.length) {
      // Same line selection
      const width = Math.max(1, endLeft - startLeft);
      return {
        top: startTop,
        left: startLeft,
        width: width,
        height: lineHeight,
      };
    } else {
      // Multi-line selection
      const textareaWidth = textarea.clientWidth - paddingLeft - 
        parseFloat(window.getComputedStyle(textarea).paddingRight || '0');
      const firstLineWidth = textareaWidth - startLeft;
      const lastLineWidth = endLeft;
      const middleLines = endLines.length - startLines.length - 1;
      
      // For multi-line, we need to render multiple rectangles or one tall rectangle
      // For simplicity, render one rectangle covering all lines
      return {
        top: startTop,
        left: startLeft,
        width: textareaWidth - paddingLeft - parseFloat(window.getComputedStyle(textarea).paddingRight || '0'),
        height: (endLines.length - startLines.length) * lineHeight,
      };
    }
  };

  if (!textareaRef.current || selections.length === 0) {
    return null;
  }

  return (
    <div ref={overlayRef} className="selection-overlay">
      {selections.map((selection) => {
        const rect = getSelectionRect(selection.start, selection.end);
        if (!rect || rect.width <= 0) return null;

        return (
          <div
            key={selection.userId}
            className="remote-selection"
            style={{
              top: `${rect.top}px`,
              left: `${rect.left}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
              backgroundColor: `${selection.color}33`, // 33 = 20% opacity in hex
              borderLeft: `2px solid ${selection.color}`,
            }}
          >
            <div
              className="selection-label"
              style={{ backgroundColor: selection.color }}
            >
              User {selection.userId.slice(0, 4)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

