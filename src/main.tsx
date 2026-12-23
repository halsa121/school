import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/geologica/vietnamese-200.css';
import '@fontsource/geologica/latin-200.css';
import '@fontsource/geologica/vietnamese-400.css';
import '@fontsource/geologica/latin-400.css';
import { App } from './App';
import { installPixelFrames } from './ui/pixelFrames';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Thiếu phần tử #root trong index.html');
installPixelFrames();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
