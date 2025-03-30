import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import './Editor.css';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (position: number) => void;
  readOnly?: boolean;
}

export interface EditorHandle {
  getTextareaRef: () => HTMLTextAreaElement | null;
}

const Editor = forwardRef<EditorHandle, EditorProps>(({
  value,
  onChange,
  onCursorChange,
  readOnly = false,
}, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    getTextareaRef: () => textareaRef.current,
  }));

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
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
        value={value}
        onChange={handleChange}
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

