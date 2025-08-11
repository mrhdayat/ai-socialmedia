import { useState, useEffect } from 'react';

function App() {
  const [backendStatus, setBackendStatus] = useState('checking...');

  useEffect(() => {
    fetch('/api/health')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(data => {
        setBackendStatus(data.status === 'ok' ? 'Connected' : 'Error');
      })
      .catch(error => {
        console.error('There was a problem with the fetch operation:', error);
        setBackendStatus('Disconnected');
      });
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center">
      <h1 className="text-4xl font-bold mb-4">AI Resume Analyzer</h1>
      <p className="text-lg">Welcome to your new full-stack application.</p>
      <div className="mt-8 p-4 border rounded-lg">
        <p>Backend Status: <span className={`font-semibold ${backendStatus === 'Connected' ? 'text-green-500' : 'text-red-500'}`}>{backendStatus}</span></p>
      </div>
    </div>
  );
}

export default App;
