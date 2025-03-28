import { useState, useRef, useEffect } from 'react';
import './Editor.css';

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  onCursorChange?: (position: number) => void;
  readOnly?: boolean;
}

export default function Editor({
  value,
  onChange,
  onCursorChange,
  readOnly = false,
}: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
}

