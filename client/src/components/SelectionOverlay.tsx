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

  // ALL HOOKS MUST BE BEFORE ANY EARLY RETURNS
  useEffect(() => {
    const textarea = textareaRef.current;
    const overlay = overlayRef.current;
    
    if (!textarea || !overlay) {
      console.log('[SelectionOverlay] Missing textarea or overlay ref');
      return;
    }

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
        console.log('[SelectionOverlay] Synced dimensions:', {
          width: textareaRect.width,
          height: textareaRect.height,
          top: textareaRect.top - containerRect.top,
          left: textareaRect.left - containerRect.left,
        });
      } else {
        console.warn('[SelectionOverlay] Could not find editor-container');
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

  // Debug: Log overlay position after render (must be before early returns)
  // Always call the hook, but only log if conditions are met
  useEffect(() => {
    // This hook always runs, but only logs if overlay exists and has selections
    if (overlayRef.current && selections.length > 0) {
      const rect = overlayRef.current.getBoundingClientRect();
      console.log('[SelectionOverlay] Overlay position after render:', {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        computedStyle: window.getComputedStyle(overlayRef.current),
      });
    }
  }, [selections]);

  // Calculate selection position and dimensions
  const getSelectionRect = (start: number, end: number) => {
    if (!textareaRef.current) {
      console.log('[SelectionOverlay] No textarea ref for getSelectionRect');
      return null;
    }
    
    if (start < 0 || end < 0 || start > end) {
      console.log('[SelectionOverlay] Invalid selection range:', { start, end });
      return null;
    }

    const textarea = textareaRef.current;
    const textBeforeStart = text.substring(0, Math.min(start, text.length));
    const textBeforeEnd = text.substring(0, Math.min(end, text.length));
    
    // Get textarea styles
    const textareaStyle = window.getComputedStyle(textarea);
    const lineHeight = parseFloat(textareaStyle.lineHeight) || 20;
    const paddingTop = parseFloat(textareaStyle.paddingTop) || 0;
    const paddingLeft = parseFloat(textareaStyle.paddingLeft) || 0;
    const scrollTop = textarea.scrollTop;
    const scrollLeft = textarea.scrollLeft;
    
    // Calculate start position
    const startLines = textBeforeStart.split('\n');
    const startLineIndex = startLines.length - 1;
    const startTop = startLineIndex * lineHeight + paddingTop - scrollTop;
    
    // Calculate textarea content width (excluding padding) - need this for wrapping calculations
    const textareaContentWidth = textarea.clientWidth - paddingLeft - parseFloat(textareaStyle.paddingRight || '0');
    
    // Use a span to measure just the text width, not the full div width
    // This is more accurate for wrapped text
    const measureSpan = document.createElement('span');
    measureSpan.style.position = 'absolute';
    measureSpan.style.visibility = 'hidden';
    measureSpan.style.whiteSpace = 'pre';
    measureSpan.style.font = textareaStyle.font;
    measureSpan.style.fontSize = textareaStyle.fontSize;
    measureSpan.style.fontFamily = textareaStyle.fontFamily;
    document.body.appendChild(measureSpan);
    
    // Measure the last line's width up to the cursor
    const lastLineBeforeStart = startLines[startLineIndex] || '';
    measureSpan.textContent = lastLineBeforeStart;
    const lastLineWidth = measureSpan.offsetWidth;
    // For wrapped text, calculate the position on the current line using modulo
    const startLeft = (lastLineWidth % textareaContentWidth || (lastLineWidth > 0 ? lastLineWidth : 0)) + paddingLeft - scrollLeft;
    
    // Calculate end position
    const endLines = textBeforeEnd.split('\n');
    const endLineIndex = endLines.length - 1;
    const endTop = endLineIndex * lineHeight + paddingTop - scrollTop;
    
    const lastLineBeforeEnd = endLines[endLineIndex] || '';
    measureSpan.textContent = lastLineBeforeEnd;
    const endLastLineWidth = measureSpan.offsetWidth;
    const endLeft = (endLastLineWidth % textareaContentWidth || (endLastLineWidth > 0 ? endLastLineWidth : 0)) + paddingLeft - scrollLeft;
    
    document.body.removeChild(measureSpan);
    
    // Handle multi-line selections
    if (startLineIndex === endLineIndex) {
      // Same line selection
      const width = Math.max(2, endLeft - startLeft);
      const rect = {
        top: startTop,
        left: startLeft,
        width: width,
        height: lineHeight,
      };
      console.log('[SelectionOverlay] Single-line rect:', rect, {
        textareaContentWidth,
        paddingLeft,
        scrollLeft,
        startLeft,
        endLeft,
        startLine: lastLineBeforeStart,
        endLine: lastLineBeforeEnd,
        lastLineWidth,
        endLastLineWidth,
      });
      return rect;
    } else {
      // Multi-line selection - return first line rectangle for now
      const width = Math.max(2, textareaContentWidth - startLeft);
      const rect = {
        top: startTop,
        left: startLeft,
        width: width,
        height: lineHeight,
      };
      console.log('[SelectionOverlay] Multi-line rect (first line only):', rect);
      return rect;
    }
  };

  // Always render the overlay div to ensure hooks run in consistent order
  // Return null only if textarea ref is missing (component not ready)
  if (!textareaRef.current) {
    return null;
  }

  console.log('[SelectionOverlay] Rendering', selections.length, 'selections');
  console.log('[SelectionOverlay] Overlay ref:', overlayRef.current);
  console.log('[SelectionOverlay] Textarea ref:', textareaRef.current);
  console.log('[SelectionOverlay] Selections data:', selections);

  return (
    <div ref={overlayRef} className="selection-overlay" style={{ 
      position: 'absolute',
      top: 0,
      left: 0,
      pointerEvents: 'none',
      zIndex: 10,
      backgroundColor: selections.length > 0 ? 'rgba(255, 0, 0, 0.1)' : 'transparent', // Temporary: red tint to see overlay
    }}>
      {selections.map((selection) => {
        console.log('[SelectionOverlay] Processing selection:', {
          userId: selection.userId,
          start: selection.start,
          end: selection.end,
        });
        
        const rect = getSelectionRect(selection.start, selection.end);
        if (!rect) {
          console.log('[SelectionOverlay] Could not calculate rect for selection');
          return null;
        }
        
        if (rect.width <= 0 || rect.height <= 0) {
          console.log('[SelectionOverlay] Invalid rect dimensions:', rect);
          return null;
        }
        
        // Ensure rect values are reasonable
        if (rect.left < -1000 || rect.left > 10000 || rect.top < -1000 || rect.top > 10000) {
          console.warn('[SelectionOverlay] Rect position seems wrong:', rect);
          // Still render it but log a warning
        }

        console.log('[SelectionOverlay] Rendering selection with rect:', rect);

        return (
          <div
            key={selection.userId}
            className="remote-selection"
            style={{
              position: 'absolute',
              top: `${rect.top}px`,
              left: `${rect.left}px`,
              width: `${Math.max(2, rect.width)}px`,
              height: `${Math.max(2, rect.height)}px`,
              backgroundColor: `${selection.color}33`, // 33 = 20% opacity in hex
              borderLeft: `2px solid ${selection.color}`,
              borderRight: `2px solid ${selection.color}`,
              pointerEvents: 'none',
              zIndex: 11,
              boxSizing: 'border-box',
            }}
          >
            <div
              className="selection-label"
              style={{ 
                backgroundColor: selection.color,
                position: 'absolute',
                top: '-20px',
                left: '0px',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 500,
                color: 'white',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                zIndex: 12,
              }}
            >
              User {selection.userId.slice(0, 4)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

