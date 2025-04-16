import { useState, useRef, useEffect } from 'react';
import Editor, { EditorHandle } from './components/Editor';
import CursorOverlay from './components/CursorOverlay';
import SelectionOverlay from './components/SelectionOverlay';
import TimeTravel from './components/TimeTravel';
import ConnectionStatus from './components/ConnectionStatus';
import UserList from './components/UserList';
import { useYjs } from './hooks/useYjs';
import { useCursorTracking } from './hooks/useCursorTracking';
import { useSelectionTracking } from './hooks/useSelectionTracking';
import './App.css';

function App() {
  const documentId = 'default';
  const [localCursorPosition, setLocalCursorPosition] = useState<number | null>(null);
  const [localSelection, setLocalSelection] = useState<{ start: number; end: number } | null>(null);
  const [isTimeTravelActive, setIsTimeTravelActive] = useState(false);
  const [replayText, setReplayText] = useState<string | null>(null);
  const editorRef = useRef<EditorHandle>(null);
  
  const { text, updateText, handleInput } = useYjs({
    documentId,
  });

  const remoteCursors = useCursorTracking(documentId, localCursorPosition);
  const remoteSelections = useSelectionTracking(documentId, localSelection);
  
  // Debug: Log remote selections
  useEffect(() => {
    console.log('[App] Remote selections updated:', remoteSelections.length, remoteSelections);
  }, [remoteSelections]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Get textarea ref from editor
  const updateTextareaRef = () => {
    if (editorRef.current) {
      textareaRef.current = editorRef.current.getTextareaRef();
    }
  };

  // Update textarea ref when editor mounts or cursor changes
  useEffect(() => {
    updateTextareaRef();
  }, [text]);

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
            onInput={!isTimeTravelActive ? handleInput : undefined}
            onCursorChange={(position) => {
              if (!isTimeTravelActive) {
                setLocalCursorPosition(position);
                updateTextareaRef();
              }
            }}
            onSelectionChange={(selection) => {
              if (!isTimeTravelActive) {
                setLocalSelection(selection);
              }
            }}
            readOnly={isTimeTravelActive}
          />
          {!isTimeTravelActive && (
            <>
              <SelectionOverlay
                text={text}
                selections={remoteSelections}
                textareaRef={textareaRef}
              />
              <CursorOverlay
                text={text}
                cursors={remoteCursors}
                textareaRef={textareaRef}
              />
            </>
          )}
        </div>
        <UserList documentId={documentId} />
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

