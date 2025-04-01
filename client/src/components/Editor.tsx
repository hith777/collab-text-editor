import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import './Editor.css';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (position: number) => void;
  onInput?: (e: React.FormEvent<HTMLTextAreaElement>) => void;
  readOnly?: boolean;
}

export interface EditorHandle {
  getTextareaRef: () => HTMLTextAreaElement | null;
}

const Editor = forwardRef<EditorHandle, EditorProps>(({
  value,
  onChange,
  onCursorChange,
  onInput,
  readOnly = false,
}, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastValueRef = useRef<string>(value);

  useImperativeHandle(ref, () => ({
    getTextareaRef: () => textareaRef.current,
  }));

  // Update textarea value when prop changes (from Yjs)
  useEffect(() => {
    if (textareaRef.current && textareaRef.current.value !== value) {
      const cursorPos = textareaRef.current.selectionStart;
      const scrollTop = textareaRef.current.scrollTop;
      textareaRef.current.value = value;
      // Restore cursor position
      textareaRef.current.setSelectionRange(cursorPos, cursorPos);
      textareaRef.current.scrollTop = scrollTop;
      lastValueRef.current = value;
    }
  }, [value]);

  const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const newValue = e.currentTarget.value;
    if (onInput) {
      onInput(e);
    } else {
      onChange(newValue);
    }
  };

  const handleSelectionChange = () => {
    if (textareaRef.current && onCursorChange) {
      const position = textareaRef.current.selectionStart;
      onCursorChange(position);
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.addEventListener('selectionchange', handleSelectionChange);
      textarea.addEventListener('keyup', handleSelectionChange);
      textarea.addEventListener('click', handleSelectionChange);

      return () => {
        textarea.removeEventListener('selectionchange', handleSelectionChange);
        textarea.removeEventListener('keyup', handleSelectionChange);
        textarea.removeEventListener('click', handleSelectionChange);
      };
    }
  }, [onCursorChange]);

  return (
    <div className="editor-container">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        defaultValue={value}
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

