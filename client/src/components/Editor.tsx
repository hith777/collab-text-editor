import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import './Editor.css';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (position: number) => void;
  onSelectionChange?: (selection: { start: number; end: number }) => void;
  onInput?: (e: React.FormEvent<HTMLTextAreaElement>) => void;
  readOnly?: boolean;
}

export interface EditorHandle {
  getTextareaRef: () => HTMLTextAreaElement | null;
  scrollToPosition: (position: number) => void;
  selectText: (start: number, end: number) => void;
}

const Editor = forwardRef<EditorHandle, EditorProps>(({
  value,
  onChange,
  onCursorChange,
  onSelectionChange,
  onInput,
  readOnly = false,
}, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastValueRef = useRef<string>(value);

  useImperativeHandle(ref, () => ({
    getTextareaRef: () => textareaRef.current,
    scrollToPosition: (position: number) => {
      if (!textareaRef.current) return;
      const textarea = textareaRef.current;
      const textBefore = value.substring(0, position);
      const lines = textBefore.split('\n');
      const lineNumber = lines.length - 1;
      const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight) || 20;
      const paddingTop = parseFloat(window.getComputedStyle(textarea).paddingTop) || 0;
      const scrollTop = lineNumber * lineHeight + paddingTop - textarea.clientHeight / 2;
      textarea.scrollTop = Math.max(0, scrollTop);
    },
    selectText: (start: number, end: number) => {
      if (!textareaRef.current) return;
      const textarea = textareaRef.current;
      textarea.setSelectionRange(start, end);
      textarea.focus();
      // Scroll to selection
      const textBefore = value.substring(0, start);
      const lines = textBefore.split('\n');
      const lineNumber = lines.length - 1;
      const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight) || 20;
      const paddingTop = parseFloat(window.getComputedStyle(textarea).paddingTop) || 0;
      const scrollTop = lineNumber * lineHeight + paddingTop - textarea.clientHeight / 2;
      textarea.scrollTop = Math.max(0, scrollTop);
    },
  }));

  // Track if we're updating from external source (Yjs) vs user input
  const isExternalUpdateRef = useRef(false);
  
  // Update textarea value when prop changes (from Yjs)
  useEffect(() => {
    if (textareaRef.current && textareaRef.current.value !== value) {
      isExternalUpdateRef.current = true;
      const cursorPos = textareaRef.current.selectionStart;
      const scrollTop = textareaRef.current.scrollTop;
      textareaRef.current.value = value;
      // Restore cursor position
      textareaRef.current.setSelectionRange(cursorPos, cursorPos);
      textareaRef.current.scrollTop = scrollTop;
      lastValueRef.current = value;
      // Reset flag after a brief delay
      setTimeout(() => {
        isExternalUpdateRef.current = false;
      }, 0);
    }
  }, [value]);

  const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    // Don't process input if this is an external update
    if (isExternalUpdateRef.current) {
      console.log('[Editor] Skipping input - external update in progress');
      return;
    }
    
    const newValue = e.currentTarget.value;
    const oldValue = lastValueRef.current;
    console.log('[Editor] 📝 User input detected:', {
      oldLength: oldValue.length,
      newLength: newValue.length,
      diff: newValue.length - oldValue.length,
      hasOnInput: !!onInput,
      hasOnChange: !!onChange,
    });
    
    lastValueRef.current = newValue;
    
    if (onInput) {
      console.log('[Editor] Calling onInput handler');
      onInput(e);
    } else if (onChange) {
      console.log('[Editor] Calling onChange handler');
      onChange(newValue);
    }
  };

  const handleSelectionChange = () => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;
    
    // Notify cursor change (for backward compatibility)
    if (onCursorChange) {
      onCursorChange(selectionStart);
    }
    
    // Notify selection change (new feature)
    if (onSelectionChange) {
      console.log('[Editor] Selection changed:', {
        start: selectionStart,
        end: selectionEnd,
        length: selectionEnd - selectionStart,
        selectedText: textarea.value.substring(selectionStart, selectionEnd),
      });
      onSelectionChange({
        start: selectionStart,
        end: selectionEnd,
      });
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      // Listen for selection changes via multiple events
      // mouseup: when user finishes selecting with mouse
      // mousemove: when user is dragging to select (throttled)
      // keyup: when user selects with keyboard (Shift+Arrow, etc.)
      // click: when user clicks (might change selection)
      
      let mouseMoveTimeout: NodeJS.Timeout | null = null;
      
      const handleMouseMove = () => {
        if (mouseMoveTimeout) clearTimeout(mouseMoveTimeout);
        mouseMoveTimeout = setTimeout(() => {
          handleSelectionChange();
        }, 50); // Throttle mousemove
      };

      textarea.addEventListener('mouseup', handleSelectionChange);
      textarea.addEventListener('mousemove', handleMouseMove);
      textarea.addEventListener('keyup', handleSelectionChange);
      textarea.addEventListener('click', handleSelectionChange);
      // onSelect is already handled via the onSelect prop, but add it here too for safety
      textarea.addEventListener('select', handleSelectionChange);

      return () => {
        if (mouseMoveTimeout) clearTimeout(mouseMoveTimeout);
        textarea.removeEventListener('mouseup', handleSelectionChange);
        textarea.removeEventListener('mousemove', handleMouseMove);
        textarea.removeEventListener('keyup', handleSelectionChange);
        textarea.removeEventListener('click', handleSelectionChange);
        textarea.removeEventListener('select', handleSelectionChange);
      };
    }
  }, [onCursorChange, onSelectionChange]);

  return (
    <div className="editor-container">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={value}
        onInput={handleInput}
        onSelect={handleSelectionChange}
        readOnly={readOnly}
        placeholder="Start typing..."
        spellCheck={false}
      />
    </div>
  );
});

Editor.displayName = 'Editor';

export default Editor;

