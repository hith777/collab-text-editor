import { useState, useRef } from 'react';
import Editor, { EditorHandle } from './components/Editor';
import CursorOverlay from './components/CursorOverlay';
import { useYjs } from './hooks/useYjs';
import { useCursorTracking } from './hooks/useCursorTracking';

function App() {
  const documentId = 'default';
  const [localCursorPosition, setLocalCursorPosition] = useState<number | null>(null);
  const editorRef = useRef<EditorHandle>(null);
  
  const { text, updateText } = useYjs({
    documentId,
  });

  const remoteCursors = useCursorTracking(documentId, localCursorPosition);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Get textarea ref from editor
  const updateTextareaRef = () => {
    if (editorRef.current) {
      textareaRef.current = editorRef.current.getTextareaRef();
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Collaborative Editor</h1>
      </header>
      <main className="app-main">
        <div style={{ position: 'relative', flex: 1 }}>
          <Editor
            ref={editorRef}
            value={text}
            onChange={updateText}
            onCursorChange={(position) => {
              setLocalCursorPosition(position);
              updateTextareaRef();
            }}
          />
          {textareaRef.current && (
            <CursorOverlay
              text={text}
              cursors={remoteCursors}
              textareaRef={textareaRef}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

