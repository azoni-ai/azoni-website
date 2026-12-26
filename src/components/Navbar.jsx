import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { bookingCta, meetLive, resumePath } from '../data/consulting';
const links = [{ path: '/projects', label: 'Work' }, { path: '/agents', label: 'AI' }, { path: '/about', label: 'About' }, { path: resumePath, label: 'Resume' }, { path: '/services', label: 'Consulting' }];
const isCurrent = (pathname, path) => (pathname === path || pathname.startsWith(`${path}/`) ? 'page' : undefined);
export default function Navbar() {
  const { pathname } = useLocation();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <header className="admin-site-header">
        <Link className="site-wordmark navbar-logo" to="/" aria-label="Azoni home"><span>azoni<span className="navbar-logo-dot">.</span></span></Link>
        <Link className="admin-view-site" to="/">View website <ArrowUpRight size={16} /></Link>
      </header>
    );
  }
  return (
    <header className="site-header">
      <Link className="site-wordmark navbar-logo" to="/" aria-label="Charlton Smith, home">
        <span aria-hidden="true">azoni<span className="navbar-logo-dot">.</span></span>
        <span className="site-wordmark-caption">Charlton Smith</span>
      </Link>
      <nav id="site-navigation" aria-label="Main navigation">
        {links.map(({ path, label }) => <Link key={path} to={path} aria-current={isCurrent(pathname, path)}>{label}</Link>)}
        {/* The spot for availability: "Book a call" shows once /meet takes bookings (meetLive). */}
        {meetLive && <Link to={bookingCta.to} aria-current={isCurrent(pathname, bookingCta.to)}>{bookingCta.label}</Link>}
      </nav>
    </header>
  );
}
