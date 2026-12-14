import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';
import './styles/consulting.css';
import './styles/site-light.css';

// netlify/edge-functions/site-og.js writes a canonical link for crawlers that skip
// JavaScript. createRoot can't adopt it, so remove it and let Seo.jsx own the only one.
document.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
