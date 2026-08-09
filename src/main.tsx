import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safely handle global circular structure or external widget errors
window.addEventListener('error', (event) => {
  if (
    event.message?.includes('Converting circular structure to JSON') ||
    event.message?.includes('loadVideoById is not a function')
  ) {
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
}, true);

window.addEventListener('unhandledrejection', (event) => {
  const reasonMsg = event.reason?.message || String(event.reason || '');
  if (
    reasonMsg.includes('Converting circular structure to JSON') ||
    reasonMsg.includes('loadVideoById is not a function')
  ) {
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
