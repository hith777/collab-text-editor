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

  // Helper function to find all matches
  const findAllMatches = useCallback((query: string, matchCase: boolean, wholeWord: boolean): Array<{ index: number; length: number }> => {
    if (!query.trim()) return [];

    const searchText = matchCase ? text : text.toLowerCase();
    const searchQuery = matchCase ? query : query.toLowerCase();
    const matches: Array<{ index: number; length: number }> = [];
    let startIndex = 0;

    while (true) {
      let index = searchText.indexOf(searchQuery, startIndex);
      if (index === -1) break;

      if (wholeWord) {
        // Check if it's a whole word
        const before = index > 0 ? text[index - 1] : ' ';
        const after = index + query.length < text.length ? text[index + query.length] : ' ';
        const isWordChar = (char: string) => /[a-zA-Z0-9_]/.test(char);
        if (isWordChar(before) || isWordChar(after)) {
          startIndex = index + 1;
          continue; // Not a whole word, skip
        }
      }

      matches.push({ index, length: query.length });
      startIndex = index + 1;
    }

    return matches;
  }, [text]);

  // Handle find functionality - scroll to and highlight matches
  const handleFind = useCallback((query: string, matchCase: boolean, wholeWord: boolean, matchIndex?: number) => {
    console.log('[App] handleFind called:', { query, matchCase, wholeWord, matchIndex, hasEditorRef: !!editorRef.current });
    
    if (!query.trim()) {
      console.log('[App] Empty query, returning');
      return;
    }
    
    if (!editorRef.current) {
      console.warn('[App] Editor ref not available');
      return;
    }

    const matches = findAllMatches(query, matchCase, wholeWord);
    console.log('[App] Found matches:', matches.length, matches);

    // Scroll to specified match (or first match if none specified)
    const targetIndex = matchIndex !== undefined && matchIndex >= 0 && matchIndex < matches.length 
      ? matchIndex 
      : matches.length > 0 ? 0 : -1;
    
    console.log('[App] Target index:', targetIndex);
    
    if (targetIndex >= 0 && editorRef.current) {
      const match = matches[targetIndex];
      console.log('[App] Selecting text at:', match.index, 'to', match.index + match.length);
      editorRef.current.selectText(match.index, match.index + match.length);
    } else {
      console.log('[App] No valid target index or editor ref');
    }
  }, [findAllMatches]);

  // Handle replace functionality
  const handleReplace = useCallback((query: string, replacement: string, matchCase: boolean, wholeWord: boolean, replaceAll: boolean = false) => {
    if (!query.trim() || !editorRef.current) {
      return;
    }

    const matches = findAllMatches(query, matchCase, wholeWord);
    if (matches.length === 0) {
      return;
    }

    if (replaceAll) {
      // Replace all matches
      let newText = text;
      let offset = 0;

      // Replace from end to start to maintain correct indices
      for (let i = matches.length - 1; i >= 0; i--) {
        const match = matches[i];
        const before = newText.substring(0, match.index + offset);
        const after = newText.substring(match.index + offset + match.length);
        newText = before + replacement + after;
        offset += replacement.length - match.length;
      }

      // Update document via Yjs
      updateText(newText);
    } else {
      // Replace single match (current match)
      // Find the current selection to determine which match to replace
      const textarea = editorRef.current.getTextareaRef();
      if (!textarea) return;

      const selectionStart = textarea.selectionStart;
      const selectionEnd = textarea.selectionEnd;
      
      // Find which match corresponds to the current selection
      let matchToReplace = -1;
      for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        if (selectionStart >= match.index && selectionStart < match.index + match.length) {
          matchToReplace = i;
          break;
        }
      }

      if (matchToReplace === -1) {
        // No match found at selection, use first match
        matchToReplace = 0;
      }

      const match = matches[matchToReplace];
      const before = text.substring(0, match.index);
      const after = text.substring(match.index + match.length);
      const newText = before + replacement + after;

      // Update document via Yjs
      updateText(newText);

      // After replace, select the replacement text
      setTimeout(() => {
        if (editorRef.current) {
          const newPosition = match.index + replacement.length;
          editorRef.current.selectText(newPosition, newPosition);
        }
      }, 100);
    }
  }, [text, findAllMatches, updateText]);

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
                    console.log('[App] Find button clicked');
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
          onFind={handleFind}
          onReplace={handleReplace}
          onClose={() => {
            console.log('[App] Closing find/replace panel');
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

