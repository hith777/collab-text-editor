import { useState, useRef } from 'react';
import Editor, { EditorHandle } from './components/Editor';
import CursorOverlay from './components/CursorOverlay';
import TimeTravel from './components/TimeTravel';
import ConnectionStatus from './components/ConnectionStatus';
import UserList from './components/UserList';
import { useYjs } from './hooks/useYjs';
import { useCursorTracking } from './hooks/useCursorTracking';
import './App.css';

function App() {
  const documentId = 'default';
  const [localCursorPosition, setLocalCursorPosition] = useState<number | null>(null);
  const [isTimeTravelActive, setIsTimeTravelActive] = useState(false);
  const [replayText, setReplayText] = useState<string | null>(null);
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

  // Handle time travel replay
  const handleReplay = (replayedText: string) => {
    setReplayText(replayedText);
  };

  // Toggle time travel mode
  const toggleTimeTravel = () => {
    setIsTimeTravelActive((prev) => {
      if (!prev) {
        // Entering time travel mode - save current state
        setReplayText(null);
      } else {
        // Exiting time travel mode - restore live editing
        setReplayText(null);
      }
      return !prev;
    });
  };

  // Use replay text when in time travel mode, otherwise use live text
  const displayText = isTimeTravelActive && replayText !== null ? replayText : text;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Collaborative Editor</h1>
        <div className="header-controls">
          <ConnectionStatus />
          <button
            onClick={toggleTimeTravel}
            className={`time-travel-toggle ${isTimeTravelActive ? 'active' : ''}`}
            title="Toggle Time Travel Debugging"
          >
            ⏱ Time Travel
          </button>
        </div>
      </header>
      <main className="app-main">
        <div style={{ position: 'relative', flex: 1 }}>
          <Editor
            ref={editorRef}
            value={displayText}
            onChange={updateText}
            onCursorChange={(position) => {
              if (!isTimeTravelActive) {
                setLocalCursorPosition(position);
                updateTextareaRef();
              }
            }}
            readOnly={isTimeTravelActive}
          />
          {textareaRef.current && !isTimeTravelActive && (
            <CursorOverlay
              text={text}
              cursors={remoteCursors}
              textareaRef={textareaRef}
            />
          )}
        </div>
        <UserList />
      </main>
      <TimeTravel
        documentId={documentId}
        onReplay={handleReplay}
        isActive={isTimeTravelActive}
        onToggle={toggleTimeTravel}
      />
    </div>
  );
}

export default App;

