import React from 'react';
import { Link } from 'react-router-dom';
import { profile } from '../data/profile';
import { projectEmailHref, resumePath } from '../data/consulting';
// /blog is left out while the build notes are switched off (blog-posts answers
// 503 until BLOG_PRIVATE_TERMS is set). Add it back once they load.
export default function Footer() {
  return (
    <footer className="site-footer">
      <p className="site-footer-reach">I take on <Link to="/services">consulting work</Link> through Azoni. Write to me at <a href={projectEmailHref}>charlton@azoni.ai</a> or find me on <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)">LinkedIn</a>.</p>
      <nav className="site-footer-links" aria-label="Footer navigation">
        <span>&copy; {new Date().getFullYear()} Azoni LLC</span>
        <Link to="/projects">Work</Link><Link to="/about">About</Link><Link to={resumePath}>Resume</Link><Link to="/contact">Contact</Link><Link to="/live">Usage and code changes</Link>
        <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in a new tab)">GitHub</a><Link to="/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}
