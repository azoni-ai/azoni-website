import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

// The same test as Layout.jsx and Navbar.jsx. The script at the top of
// public/index.html makes it too, before the first paint.
export const isAdminPath = (pathname) => pathname === '/admin' || pathname.startsWith('/admin/');

/**
 * Keeps the admin-page class on <html> in step with the route, so
 * src/styles/index.css paints /admin dark and every other page white, also
 * after moving between them inside the app (the admin's "View website" link,
 * the back button). Place it inside <Router>, outside <Suspense>.
 */
const AdminPageMark = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('admin-page', isAdminPath(pathname));
  }, [pathname]);

  return null;
};

export default AdminPageMark;
