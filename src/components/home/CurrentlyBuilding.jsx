// Not used by any page. Kept for reference; its copy is out of date.
import React from 'react';
import { Link } from 'react-router-dom';
import { profile as staticProfile } from '../../data/profile';
import useHomeSummary from '../../hooks/useHomeSummary';

/**
 * Small "Now" line between hero tagline and stats.
 *
 * Source priority:
 *   1. Live profile.currentlyBuilding from Firestore
 *   2. Static profile.currentlyBuilding (hand-edited fallback)
 *   3. Latest blog_published event in agent_activity (Scribe's title)
 *
 * Falls back to rendering nothing if none of the above are available.
 */
const CurrentlyBuilding = ({ profile }) => {
  const overrideText =
    profile?.currentlyBuilding ||
    profile?.currentFocus ||
    staticProfile?.currentlyBuilding ||
    staticProfile?.currentFocus;

  // Latest blog comes from the shared cached summary (no live listener).
  const summary = useHomeSummary();
  const latestPost = overrideText ? null : summary?.latestBlog || null;

  let text = null;
  let href = null;

  if (overrideText) {
    text = overrideText;
  } else if (latestPost?.title) {
    text = latestPost.title;
    if (latestPost.slug) href = `/blog/${latestPost.slug}`;
  }

  if (!text) return null;

  const inner = (
    <>
      <span className="hero-now-pulse" aria-hidden="true" />
      <span className="hero-now-label">Now</span>
      <span className="hero-now-sep" aria-hidden="true">·</span>
      <span className="hero-now-text">{text}</span>
      {href && <span className="hero-now-arrow" aria-hidden="true">→</span>}
    </>
  );

  return href ? (
    <Link to={href} className="hero-now hero-now--link" aria-label={`Now: ${text}`}>
      {inner}
    </Link>
  ) : (
    <div className="hero-now" aria-label={`Now: ${text}`}>
      {inner}
    </div>
  );
};

export default CurrentlyBuilding;
