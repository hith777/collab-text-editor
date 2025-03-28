import Editor from './components/Editor';
import { useYjs } from './hooks/useYjs';

function App() {
  const { text, updateText } = useYjs({
    documentId: 'default',
  });

  return (
    <div className="app">
      <header className="app-header">
        <h1>Collaborative Editor</h1>
      </header>
      <main className="app-main">
        <Editor
          value={text}
          onChange={updateText}
        />
      </main>
    </div>
  );
}

export default App;

