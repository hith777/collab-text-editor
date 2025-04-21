import { useState, useRef, useEffect, useCallback } from 'react';
import Editor, { EditorHandle } from './components/Editor';
import CursorOverlay from './components/CursorOverlay';
import SelectionOverlay from './components/SelectionOverlay';
import TimeTravel from './components/TimeTravel';
import ConnectionStatus from './components/ConnectionStatus';
import UserList from './components/UserList';
import FindReplace from './components/FindReplace';
import { useYjs } from './hooks/useYjs';
import { useCursorTracking } from './hooks/useCursorTracking';
import { useSelectionTracking } from './hooks/useSelectionTracking';
import { exportAsText, exportAsMarkdown, triggerFileInput, importFile } from './utils/export';
import './App.css';

function App() {
  const documentId = 'default';
  const [localCursorPosition, setLocalCursorPosition] = useState<number | null>(null);
  const [localSelection, setLocalSelection] = useState<{ start: number; end: number } | null>(null);
  const [isTimeTravelActive, setIsTimeTravelActive] = useState(false);
  const [replayText, setReplayText] = useState<string | null>(null);
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findOptions, setFindOptions] = useState({ matchCase: false, wholeWord: false });
  const editorRef = useRef<EditorHandle>(null);
  
  const { text, updateText, handleInput, undo, redo, canUndo, canRedo } = useYjs({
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

  // Handle export functionality
  const handleExport = (format: 'txt' | 'md' = 'txt') => {
    const contentToExport = displayText.trim();
    
    // Don't export if content is empty
    if (!contentToExport) {
      alert('Cannot export empty document');
      return;
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filename = `collaborative-editor-${timestamp}`;
    
    if (format === 'md') {
      exportAsMarkdown(contentToExport, filename);
    } else {
      exportAsText(contentToExport, filename);
    }
  };

  // Handle import functionality
  const handleImport = async () => {
    if (isTimeTravelActive) {
      alert('Cannot import while Time Travel mode is active');
      return;
    }

    try {
      const file = await triggerFileInput('.txt,.md,.json,text/*');
      if (!file) {
        return; // User cancelled
      }

      const result = await importFile(file);
      console.log('[Import] File imported:', {
        filename: result.filename,
        fileType: result.fileType,
        contentLength: result.content.length,
      });

      // Update the document with imported content
      // Use updateText to replace the entire document
      updateText(result.content);
      
      // Show success message
      alert(`Successfully imported "${result.filename}" (${result.content.length} characters)`);
    } catch (error) {
      console.error('[Import] Error importing file:', error);
      alert('Error importing file. Please try again.');
    }
  };

  // Handle keyboard shortcuts for undo/redo and find
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+F or Cmd+F for find
      if ((e.ctrlKey || e.metaKey) && e.key === 'f' && !e.shiftKey) {
        e.preventDefault();
        if (!isTimeTravelActive) {
          setIsFindReplaceOpen(true);
          setShowReplace(false);
        }
        return;
      }

      // Ctrl+H or Cmd+H for find and replace
      if ((e.ctrlKey || e.metaKey) && e.key === 'h' && !e.shiftKey) {
        e.preventDefault();
        if (!isTimeTravelActive) {
          setIsFindReplaceOpen(true);
          setShowReplace(true);
        }
        return;
      }

      // Ctrl+Z or Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo && !isTimeTravelActive && !isFindReplaceOpen) {
          undo();
        }
      }
      // Ctrl+Shift+Z or Ctrl+Y or Cmd+Shift+Z or Cmd+Y for redo
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key === 'y')
      ) {
        e.preventDefault();
        if (canRedo && !isTimeTravelActive && !isFindReplaceOpen) {
          redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [canUndo, canRedo, undo, redo, isTimeTravelActive, isFindReplaceOpen]);

    return (
      <div className="app">
        <header className="app-header">
          <h1>Collaborative Editor</h1>
          <div className="header-controls">
            <ConnectionStatus />
            {!isTimeTravelActive && (
              <>
                <div className="undo-redo-controls">
                  <button
                    onClick={undo}
                    disabled={!canUndo}
                    className="undo-btn"
                    title="Undo (Ctrl+Z)"
                  >
                    ↶ Undo
                  </button>
                  <button
                    onClick={redo}
                    disabled={!canRedo}
                    className="redo-btn"
                    title="Redo (Ctrl+Shift+Z or Ctrl+Y)"
                  >
                    ↷ Redo
                  </button>
                </div>
                <div className="export-controls">
                  <button
                    onClick={() => handleImport()}
                    className="import-btn"
                    title="Import File"
                  >
                    ⬆ Import
                  </button>
                  <button
                    onClick={() => handleExport('txt')}
                    disabled={!text.trim()}
                    className="export-btn"
                    title={text.trim() ? "Export as Text File" : "Cannot export empty document"}
                  >
                    ⬇ Export
                  </button>
                </div>
                <button
                  onClick={() => {
                    setIsFindReplaceOpen(true);
                    setShowReplace(false);
                  }}
                  className="find-btn"
                  title="Find (Ctrl+F)"
                >
                  🔍 Find
                </button>
              </>
            )}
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
      {isFindReplaceOpen && (
        <FindReplace
          text={text}
          onFind={(query, matchCase, wholeWord, matchIndex) => handleFind(query, matchCase, wholeWord, matchIndex)}
          onClose={() => {
            setIsFindReplaceOpen(false);
            setShowReplace(false);
            setFindQuery('');
          }}
          showReplace={showReplace}
        />
      )}
    </div>
  );
}

export default App;

