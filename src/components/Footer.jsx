import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { profile } from '../data/profile';
import { projectEmailHref, resumePath } from '../data/consulting';
// /blog stays unlisted until the build notes come back: it isn't linked here or
// in the sitemap, and it's noindex (blog-posts answers 503 until
// BLOG_PRIVATE_TERMS is set). Add the link back when the notes load again.
export default function Footer() {
  // A page drawn at build time can still say last year in January. React leaves that text alone
  // when it takes over the page, so the new key makes it write the line again.
  const [running, setRunning] = useState(false);
  useEffect(() => { setRunning(true); }, []);
  return (
    <footer className="site-footer">
      <p className="site-footer-reach">I take on <Link to="/services">consulting work</Link> through Azoni. Write to me at <a href={projectEmailHref}>charlton@azoni.ai</a> or find me on <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">LinkedIn</a>.</p>
      <nav className="site-footer-links" aria-label="Footer navigation">
        <span key={running ? 'now' : 'drawn'} suppressHydrationWarning>&copy; {new Date().getFullYear()} Azoni LLC</span>
        <Link to="/projects">Work</Link><Link to="/agents">How I build with agents</Link><Link to="/about">About</Link><Link to={resumePath}>Resume</Link><Link to="/contact">Contact</Link><Link to="/live">Code changes</Link>
        <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">GitHub</a><Link to="/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}
