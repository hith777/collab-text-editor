import { useState, useEffect, useRef } from 'react';
import './FindReplace.css';

interface FindReplaceProps {
  text: string;
  onFind: (query: string, matchCase: boolean, wholeWord: boolean, matchIndex?: number) => void;
  onReplace?: (query: string, replacement: string, matchCase: boolean, wholeWord: boolean, replaceAll: boolean) => void;
  onClose: () => void;
  showReplace?: boolean;
}

interface SearchMatch {
  index: number;
  length: number;
}

export default function FindReplace({
  text,
  onFind,
  onReplace,
  onClose,
  showReplace = false,
}: FindReplaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [currentMatchIndex, setCurrentMatchIndex] = useState<number>(-1);
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus search input when component mounts or when panel opens
  useEffect(() => {
    console.log('[FindReplace] Component mounted/updated, focusing input');
    if (searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.select();
      console.log('[FindReplace] Input focused');
    } else {
      console.warn('[FindReplace] Input ref not available');
    }
  }, []);

  // Perform search when query or options change
  useEffect(() => {
    console.log('[FindReplace] Search effect triggered:', { searchQuery, matchCase, wholeWord, textLength: text.length });
    
    if (!searchQuery.trim()) {
      setMatches([]);
      setCurrentMatchIndex(-1);
      onFind('', matchCase, wholeWord);
      return;
    }

    const foundMatches = findMatches(text, searchQuery, matchCase, wholeWord);
    console.log('[FindReplace] Found matches:', foundMatches.length, foundMatches);
    setMatches(foundMatches);
    
    if (foundMatches.length > 0) {
      // If current index is still valid, keep it; otherwise reset to 0
      let newIndex = 0;
      if (currentMatchIndex >= 0 && currentMatchIndex < foundMatches.length) {
        // Check if the match at current index is still at the same position
        // (useful after replace operations)
        newIndex = currentMatchIndex;
      } else {
        newIndex = 0;
      }
      setCurrentMatchIndex(newIndex);
      console.log('[FindReplace] Setting match index to:', newIndex, 'out of', foundMatches.length);
      // Notify parent to scroll to this match
      onFind(searchQuery, matchCase, wholeWord, newIndex);
    } else {
      setCurrentMatchIndex(-1);
      onFind('', matchCase, wholeWord);
    }
  }, [searchQuery, matchCase, wholeWord, text]); // Removed onFind and currentMatchIndex from dependencies

  // Find all matches in text
  const findMatches = (
    text: string,
    query: string,
    matchCase: boolean,
    wholeWord: boolean
  ): SearchMatch[] => {
    if (!query) return [];

    const searchText = matchCase ? text : text.toLowerCase();
    const searchQuery = matchCase ? query : query.toLowerCase();
    const matches: SearchMatch[] = [];

    let startIndex = 0;
    while (true) {
      const index = searchText.indexOf(searchQuery, startIndex);
      if (index === -1) break;

      // Check whole word requirement
      if (wholeWord) {
        const before = index > 0 ? text[index - 1] : ' ';
        const after = index + query.length < text.length ? text[index + query.length] : ' ';
        const isWordChar = (char: string) => /[a-zA-Z0-9_]/.test(char);
        
        if (isWordChar(before) || isWordChar(after)) {
          startIndex = index + 1;
          continue;
        }
      }

      matches.push({ index, length: query.length });
      startIndex = index + 1;
    }

    return matches;
  };

  // Navigate to next match
  const goToNext = () => {
    if (matches.length === 0) return;
    const nextIndex = (currentMatchIndex + 1) % matches.length;
    setCurrentMatchIndex(nextIndex);
    onFind(searchQuery, matchCase, wholeWord, nextIndex);
  };

  // Navigate to previous match
  const goToPrevious = () => {
    if (matches.length === 0) return;
    const prevIndex = currentMatchIndex <= 0 ? matches.length - 1 : currentMatchIndex - 1;
    setCurrentMatchIndex(prevIndex);
    onFind(searchQuery, matchCase, wholeWord, prevIndex);
  };


  // Handle replace (single match)
  const handleReplace = () => {
    if (!onReplace || matches.length === 0 || currentMatchIndex === -1) return;
    
    onReplace(searchQuery, replaceQuery, matchCase, wholeWord, false);
    
    // After replace, the text will change and useEffect will re-run to find new matches
    // We'll stay at the same position (or move to next if current was replaced)
  };

  // Handle replace all
  const handleReplaceAll = () => {
    if (!onReplace || matches.length === 0) return;
    
    const count = matches.length;
    onReplace(searchQuery, replaceQuery, matchCase, wholeWord, true);
    
    // After replace all, reset to first match
    setCurrentMatchIndex(-1);
    // The useEffect will re-run when text changes
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape to close
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      // Enter to find next (when search input is focused)
      if (e.key === 'Enter' && document.activeElement === searchInputRef.current) {
        e.preventDefault();
        if (e.shiftKey) {
          goToPrevious();
        } else {
          goToNext();
        }
        return;
      }

      // F3 to find next, Shift+F3 to find previous
      if (e.key === 'F3') {
        e.preventDefault();
        if (e.shiftKey) {
          goToPrevious();
        } else {
          goToNext();
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [matches, currentMatchIndex]);

  return (
    <div className="find-replace-panel">
      <div className="find-replace-header">
        <h3>{showReplace ? 'Find and Replace' : 'Find'}</h3>
        <button onClick={onClose} className="close-btn" title="Close (Esc)">
          ×
        </button>
      </div>
      <div className="find-replace-content">
        <div className="find-section">
          <div className="input-group">
            <label htmlFor="search-input">Find:</label>
            <input
              ref={searchInputRef}
              id="search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="search-input"
            />
            <div className="match-info">
              {matches.length > 0 ? (
                <span>
                  {currentMatchIndex + 1} of {matches.length}
                </span>
              ) : searchQuery ? (
                <span className="no-matches">No matches</span>
              ) : null}
            </div>
          </div>
          {showReplace && (
            <div className="input-group">
              <label htmlFor="replace-input">Replace:</label>
              <input
                id="replace-input"
                type="text"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Replace with..."
                className="replace-input"
              />
            </div>
          )}
        </div>
        <div className="options-section">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
            />
            Match case
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={wholeWord}
              onChange={(e) => setWholeWord(e.target.checked)}
            />
            Whole word
          </label>
        </div>
        <div className="actions-section">
          <button
            onClick={goToPrevious}
            disabled={matches.length === 0}
            className="nav-btn"
            title="Previous (Shift+Enter or Shift+F3)"
          >
            ↑ Previous
          </button>
          <button
            onClick={goToNext}
            disabled={matches.length === 0}
            className="nav-btn"
            title="Next (Enter or F3)"
          >
            ↓ Next
          </button>
          {showReplace && onReplace && (
            <>
              <button
                onClick={handleReplace}
                disabled={matches.length === 0 || currentMatchIndex === -1}
                className="replace-btn"
                title="Replace current match"
              >
                Replace
              </button>
              <button
                onClick={handleReplaceAll}
                disabled={matches.length === 0}
                className="replace-all-btn"
                title="Replace all matches"
              >
                Replace All
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

