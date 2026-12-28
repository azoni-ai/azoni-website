import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ScrollToTop from './ScrollToTop';

let mockPlace;
jest.mock('react-router-dom', () => ({ useLocation: () => mockPlace }), { virtual: true });

let page;
let root;
const scrolledTo = jest.fn();
const addSection = (id) => { page.appendChild(Object.assign(document.createElement('section'), { id })); };
const go = (pathname, hash = '') => {
  mockPlace = { pathname, hash };
  act(() => root.render(<ScrollToTop />));
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  scrolledTo.mockClear();
  window.scrollTo = (x, y) => scrolledTo(y);
  Element.prototype.scrollIntoView = function scrollIntoView() { scrolledTo(this.id); };
  page = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'root' }));
  root = createRoot(document.createElement('div'));
});

afterEach(() => {
  act(() => root.unmount());
  page.remove();
});

test('the page a visit starts on keeps its place, and every page after it starts at the top', () => {
  go('/about');
  expect(scrolledTo).not.toHaveBeenCalled();
  go('/projects');
  expect(scrolledTo.mock.calls).toEqual([[0]]);
});

test('the browser goes to the section a visit starts at, and the app to every section after it', () => {
  addSection('t-mobile');
  addSection('capital-one');
  go('/about', '#t-mobile');
  expect(scrolledTo).not.toHaveBeenCalled();
  go('/about', '#capital-one');
  expect(scrolledTo.mock.calls).toEqual([['capital-one']]);
});

test('a section that only appears once its page has loaded is still found', async () => {
  go('/about', '#t-mobile');
  addSection('t-mobile');
  await act(async () => {});
  expect(scrolledTo.mock.calls).toEqual([['t-mobile']]);
});
