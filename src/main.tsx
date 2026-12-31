import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (typeof window !== 'undefined') {
  const origin = window.location.origin;
  const host = window.location.hostname.toLowerCase();
  if (origin && !host.includes('aistudio.google.com') && !host.includes('localhost')) {
    const canonicalUrl = `${origin}${window.location.pathname === '/invite' ? '/' : window.location.pathname}`;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
    const ogUrlEl = document.querySelector('meta[property="og:url"]');
    if (ogUrlEl) ogUrlEl.setAttribute('content', canonicalUrl);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration failure in restricted iframe contexts
      });
    });
  }
}
