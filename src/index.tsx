import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles/index.css';

const RETIRED_CACHES = ['bgm-audio', 'google-fonts-stylesheets', 'google-fonts-webfonts'];

if (typeof caches !== 'undefined') {
  for (const name of RETIRED_CACHES) {
    void caches.delete(name);
  }
}

registerSW({ immediate: true });

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
