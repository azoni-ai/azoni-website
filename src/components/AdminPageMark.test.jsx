import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import AdminPageMark, { isAdminPath } from './AdminPageMark';

let mockPathname = '/';
jest.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: mockPathname }),
}), { virtual: true });

const PATHS = ['/', '/admin', '/admin/', '/admin/billing', '/administrator', '/projects/admin', '/Admin', '/chat'];
const ADMIN_PATHS = ['/admin', '/admin/', '/admin/billing'];
const marked = () => document.documentElement.classList.contains('admin-page');

afterEach(() => {
  document.documentElement.classList.remove('admin-page');
  mockPathname = '/';
});

test('isAdminPath matches /admin and the addresses under it, and nothing else', () => {
  expect(PATHS.filter(isAdminPath)).toEqual(ADMIN_PATHS);
});

test('the script in public/index.html marks the same addresses before the first paint', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((code) => code.includes('admin-page'));
  expect(script).toBeDefined();
  const markedByScript = PATHS.filter((pathname) => {
    const classes = new Set();
    const document = { documentElement: { classList: { add: (name) => classes.add(name) } } };
    vm.runInNewContext(script, { location: { pathname }, document });
    return classes.has('admin-page');
  });
  expect(markedByScript).toEqual(ADMIN_PATHS);
});

test('the class follows the route when the page changes inside the app', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const visit = (pathname) => {
    mockPathname = pathname;
    act(() => root.render(<AdminPageMark />));
    return marked();
  };
  expect(visit('/admin')).toBe(true);
  expect(visit('/')).toBe(false);
  expect(visit('/admin/billing')).toBe(true);
  expect(visit('/projects')).toBe(false);
  act(() => root.unmount());
  container.remove();
});

test('a public page clears a mark left from an earlier /admin', () => {
  document.documentElement.classList.add('admin-page');
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<AdminPageMark />));
  expect(marked()).toBe(false);
  act(() => root.unmount());
  container.remove();
});
