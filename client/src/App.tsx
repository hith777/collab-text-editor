import { useState } from 'react';
import Editor from './components/Editor';

function App() {
  const [editorValue, setEditorValue] = useState('');

  return (
    <div className="app">
      <header className="app-header">
        <h1>Collaborative Editor</h1>
      </header>
      <main className="app-main">
        <Editor
          value={editorValue}
          onChange={setEditorValue}
        />
      </main>
    </div>
  );
}

export default App;

