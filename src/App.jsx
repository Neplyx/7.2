import { useEffect, useRef, useState } from 'react';
import './App.css';

function App() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');
  const workerRef = useRef(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const calculate = () => {
    workerRef.current?.terminate();
    workerRef.current = null;

    const value = Number(input);
    if (input.trim() === '' || !Number.isSafeInteger(value) || value < 0) {
      setResult('Please enter a non-negative integer');
      return;
    }

    setResult('Calculating...');
    const worker = new Worker('/worker.js');
    workerRef.current = worker;

    worker.onmessage = (event) => {
      if (workerRef.current !== worker) return;
      setResult(`Result: ${event.data}`);
      worker.terminate();
      workerRef.current = null;
    };
    worker.onerror = () => {
      if (workerRef.current !== worker) return;
      setResult('Calculation failed');
      worker.terminate();
      workerRef.current = null;
    };
    worker.postMessage({ data: value });
  };

  return (
    <div className="app">
      <h1>Fibonacci 🌀</h1>
      <input type="number" placeholder="Insert a number" min="0" step="1" value={input} onChange={(event) => setInput(event.target.value)} />
      <button onClick={calculate}>Calculate</button>
      <div className="result" data-testid="result">{result}</div>
    </div>
  );
}

export default App;
