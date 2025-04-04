import { useState, useEffect, useRef } from 'react';
import * as Y from 'yjs';
import { getSocket } from '../services/socket';
import './TimeTravel.css';

interface HistoryEntry {
  documentId: string;
  update: number[];
  timestamp: number;
}

interface TimeTravelProps {
  documentId: string;
  onReplay: (text: string) => void;
  isActive: boolean;
  onToggle: () => void;
}

export default function TimeTravel({
  documentId,
  onReplay,
  isActive,
  onToggle,
}: TimeTravelProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);

  // Load history from server when active
  useEffect(() => {
    if (!isActive) {
      // Reset when inactive
      setHistory([]);
      setCurrentIndex(-1);
      return;
    }

    const socket = getSocket();
    socketRef.current = socket;

    const handleHistoryData = (data: { documentId: string; history: HistoryEntry[] }) => {
      if (data.documentId === documentId) {
        console.log('[TimeTravel] ✅ Received history:', data.history.length, 'updates');
        if (data.history.length > 0) {
          console.log('[TimeTravel] History timestamps:', data.history.map(h => new Date(h.timestamp).toLocaleTimeString()));
        }
        setHistory(data.history);
        if (data.history.length > 0) {
          setCurrentIndex(data.history.length - 1);
        } else {
          setCurrentIndex(-1);
        }
      } else {
        console.log('[TimeTravel] ⚠️ Received history for wrong document:', data.documentId, 'expected:', documentId);
      }
    };

    socket.on('history-data', handleHistoryData);
    console.log('[TimeTravel] 📤 Requesting history for document:', documentId);
    socket.emit('get-history', documentId);

    return () => {
      socket.off('history-data', handleHistoryData);
    };
  }, [documentId, isActive]);

  // Replay document state up to a specific index
  const replayToIndex = (index: number) => {
    if (index < 0 || index >= history.length) return;

    const doc = new Y.Doc();
    const yText = doc.getText('content');

    // Apply all updates up to and including the target index
    for (let i = 0; i <= index; i++) {
      const entry = history[i];
      const update = new Uint8Array(entry.update);
      Y.applyUpdate(doc, update);
    }

    const text = yText.toString();
    onReplay(text);
    setCurrentIndex(index);
  };

  // Handle scrubber change
  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const index = parseInt(e.target.value, 10);
    replayToIndex(index);
    setIsPlaying(false);
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current);
      playIntervalRef.current = null;
    }
  };

  // Play/pause automatic replay
  const togglePlay = () => {
    if (isPlaying) {
      // Pause
      setIsPlaying(false);
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    } else {
      // Play
      setIsPlaying(true);
      if (currentIndex < history.length - 1) {
        playIntervalRef.current = setInterval(() => {
          setCurrentIndex((prev) => {
            const next = prev + 1;
            if (next < history.length) {
              replayToIndex(next);
              return next;
            } else {
              setIsPlaying(false);
              if (playIntervalRef.current) {
                clearInterval(playIntervalRef.current);
                playIntervalRef.current = null;
              }
              return prev;
            }
          });
        }, 100); // 100ms per update
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, []);

  if (!isActive) {
    return null;
  }

  // Show message if no history yet
  if (history.length === 0) {
    return (
      <div className="time-travel-panel">
        <div className="time-travel-header">
          <h3>Time Travel Debugging</h3>
          <button onClick={onToggle} className="close-btn">
            ×
          </button>
        </div>
        <div className="time-travel-content">
          <p>No history yet. Start typing to see document history!</p>
          <p className="time-travel-hint">
            The Time Travel feature lets you scrub through all document changes
            to see how the document evolved over time.
          </p>
        </div>
      </div>
    );
  }

  const maxIndex = history.length - 1;
  const currentTime = currentIndex >= 0 ? history[currentIndex].timestamp : 0;
  const startTime = history[0]?.timestamp || 0;
  const endTime = history[maxIndex]?.timestamp || 0;
  const duration = endTime - startTime;
  const currentTimeInDuration = currentTime - startTime;
  const percentage = duration > 0 ? (currentTimeInDuration / duration) * 100 : 0;

  return (
    <div className="time-travel-panel">
      <div className="time-travel-header">
        <h3>Time Travel Debugging</h3>
        <button onClick={onToggle} className="close-btn">
          ×
        </button>
      </div>
      <div className="time-travel-controls">
        <div className="scrubber-container">
          <input
            type="range"
            min="0"
            max={maxIndex}
            value={currentIndex}
            onChange={handleScrubberChange}
            className="scrubber"
          />
          <div className="scrubber-info">
            <span>Update {currentIndex + 1} of {history.length}</span>
            <span>{new Date(currentTime).toLocaleTimeString()}</span>
          </div>
        </div>
        <div className="playback-controls">
          <button
            onClick={() => replayToIndex(0)}
            disabled={currentIndex === 0}
            className="control-btn"
          >
            ⏮
          </button>
          <button
            onClick={() => replayToIndex(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            className="control-btn"
          >
            ⏪
          </button>
          <button onClick={togglePlay} className="control-btn play-btn">
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button
            onClick={() => replayToIndex(Math.min(maxIndex, currentIndex + 1))}
            disabled={currentIndex === maxIndex}
            className="control-btn"
          >
            ⏩
          </button>
          <button
            onClick={() => replayToIndex(maxIndex)}
            disabled={currentIndex === maxIndex}
            className="control-btn"
          >
            ⏭
          </button>
        </div>
      </div>
    </div>
  );
}

