import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ProgressProvider } from './progress.jsx';
import './index.css';

if (import.meta.env.DEV) import('./devtest.js');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProgressProvider>
      <App />
    </ProgressProvider>
  </React.StrictMode>,
);
