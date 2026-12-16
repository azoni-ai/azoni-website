import React, { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLocation } from 'react-router-dom';
import '../styles/admin-shell.css';

// public/index.html loads only the public pages' fonts. The admin keeps its
// original set (admin-shell.css), loaded the first time /admin opens.
// Fraunces here asks for the same weight range (400..700) as the wordmark
// subset in index.html. Browsers then treat the two as one font, and this full
// one, added later at the end of <head>, draws the admin's text. With different
// ranges, Chrome picks the subset for admin headings and draws most of their
// letters in Georgia.
export const ADMIN_FONTS_HREF = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400&family=JetBrains+Mono:wght@400;500&family=Sora:wght@400;600;700&display=swap';

const useAdminFonts = (isAdmin) => {
  useEffect(() => {
    if (!isAdmin || document.querySelector('link[data-admin-fonts]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = ADMIN_FONTS_HREF;
    link.setAttribute('data-admin-fonts', '');
    document.head.appendChild(link);
  }, [isAdmin]);
};

const Layout = ({ children, hideFooter = false }) => {
  const { pathname } = useLocation();
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  useAdminFonts(isAdmin);
  return (
    <div className={isAdmin ? 'private-site' : 'consulting-site'}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>{children}</main>
      {!hideFooter && !isAdmin && <Footer />}
    </div>
  );
};

export default Layout;
