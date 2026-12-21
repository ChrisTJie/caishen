import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { recoverRestore } from './lib/restoreStorage';
import './styles/index.css';

const RETIRED_CACHES = [
  'bgm-audio',
  'bgm-audio-v2',
  'google-fonts-stylesheets',
  'google-fonts-webfonts',
];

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

let storage: Storage | undefined;
try {
  storage = window.localStorage;
} catch {
  // Private browsing can disable storage. The app still works in memory.
}
if (storage) {
  try {
    recoverRestore(storage);
  } catch {
    rootElement.textContent = '上次還原尚未復原。請勿清除網站資料，確認儲存權限與空間後重新載入。';
    throw new Error('無法復原上次備份');
  }
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
