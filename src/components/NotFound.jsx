import React from 'react';
import { Link } from 'react-router-dom';
import Layout from './Layout';
import Seo from './Seo';
import { bookingCta, resumePath } from '../data/consulting';

// The one "not found" page, for unknown URLs (App.jsx) and unknown project ids
// (ProjectDetail.jsx). Seo leaves out the canonical on noindex pages, so it has none.
const NotFound = ({
  seoTitle = 'Page not found',
  title = 'Page not found.',
  message = 'This page may have moved. You can see my work, read my resume or get in touch.',
}) => (
  <Layout>
    <Seo title={seoTitle} noIndex />
    <div className="consult-page consult-container not-found">
      <p className="consult-eyebrow">404</p>
      <h1>{title}</h1>
      <p>{message}</p>
      <div className="consult-actions">
        <Link className="consult-button" to="/projects">See my work</Link>
        <Link className="consult-text-link" to={resumePath}>Resume</Link>
        <Link className="consult-text-link" to={bookingCta.to}>{bookingCta.label}</Link>
      </div>
    </div>
  </Layout>
);

export default NotFound;
