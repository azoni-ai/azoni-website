import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';
import './styles/consulting.css';
import './styles/site-light.css';

// netlify/edge-functions/site-og.js writes a canonical link and a meta description for
// readers that skip JavaScript. createRoot can't adopt them, so remove them and let
// Seo.jsx own the only ones.
document.querySelectorAll('link[rel="canonical"], meta[name="description"]').forEach((node) => node.remove());

const root = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// A page the sitemap lists arrives already drawn (scripts/prerender.cjs), with its address in
// data-page, and React takes over what is on the screen. Any other address starts empty.
const address = window.location.pathname.replace(/(.)\/+$/, '$1');
if (root.dataset.page === address) hydrateRoot(root, app);
else createRoot(root).render(app);
