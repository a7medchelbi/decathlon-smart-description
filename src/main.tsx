import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './assets/styles/tokens.css';
import './assets/styles/global.css';
import './assets/styles/experiences.css';
import './assets/styles/scene.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error(
    "Élément #root introuvable dans index.html : l'application ne peut pas démarrer.",
  );
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
