import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import ErrorBoundary from "./components/ErrorBoundary";
import Loading from "./components/Loading";
import ScrollToTop from "./components/ScrollToTop";
import AdminPageMark from "./components/AdminPageMark";
import NotFound from "./components/NotFound";
import FloatingAssistant from "./components/FloatingAssistant";

// Lazy load pages for code splitting
const Home = lazy(() => import("./pages/Home"));
// SpellBrigade is a ~15k-line game engine; keep it out of the main bundle so the
// consulting pages don't pay to parse it. Only /game pulls the chunk.
const SpellBrigade = lazy(() => import("./components/SpellBrigade"));
const Agents = lazy(() => import("./pages/Agents"));
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const Chat = lazy(() => import("./pages/Chat"));
const Resume = lazy(() => import("./pages/Resume"));
const Admin = lazy(() => import("./pages/Admin"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const AiTools = lazy(() => import("./pages/AiTools"));
const AiToolDetail = lazy(() => import("./pages/AiToolDetail"));
const MoltbookAgent = lazy(() => import("./pages/MoltbookAgent"));
const Board = lazy(() => import("./pages/Board"));
const Live = lazy(() => import("./pages/Live"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Services = lazy(() => import("./pages/Services"));
const Contact = lazy(() => import("./pages/Contact"));
const Meet = lazy(() => import("./pages/Meet"));

// scripts/prerender.cjs passes a Router of its own, which draws one address without a browser.
const App = ({ Router = BrowserRouter }) => {
  useEffect(() => {
    // One visit per tab. Browsers that block site data throw on any storage
    // access, and App sits above the ErrorBoundary, so an uncaught throw here
    // blanks the whole site; log once per page load instead.
    let firstInTab = true;
    try {
      firstInTab = !sessionStorage.getItem('_av');
      if (firstInTab) sessionStorage.setItem('_av', '1');
    } catch {
      // Storage blocked: keep firstInTab true.
    }
    if (firstInTab) fetch('/.netlify/functions/log-visit', { method: 'POST' }).catch(() => {});
  }, []);

  return (
    <ErrorBoundary>
      <AppProvider>
        <Router>
          <ScrollToTop />
          <AdminPageMark />
          <Suspense fallback={<Loading fullScreen message="Loading..." />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/meet" element={<Meet />} />
              <Route path="/about" element={<About />} />
              <Route path="/aboutme" element={<Navigate to="/about" replace />} />
              <Route path="/agents" element={<Agents />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/ai-tools" element={<AiTools />} />
              <Route path="/ai-tools/:slug" element={<AiToolDetail />} />
              <Route path="/moltbook" element={<MoltbookAgent />} />
              <Route path="/game" element={<SpellBrigade />} />
              <Route path="/live" element={<Live />} />
              {/* Consolidated into /live, which shows only code changes now. These
                  <Navigate> routes serve links inside the app; public/_redirects
                  sends the same old addresses to their pages with a 301. */}
              <Route path="/activity" element={<Navigate to="/live" replace />} />
              <Route path="/commits" element={<Navigate to="/live" replace />} />
              <Route path="/leaderboard" element={<Navigate to="/live" replace />} />
              {/* Board kanban stays; Hub retired into the live project cards */}
              <Route path="/board" element={<Board />} />
              <Route path="/hub" element={<Navigate to="/projects" replace />} />
              {/* Netlify serves the app's own file at /index.html, before any rule in
                  public/_redirects, so the app sends that address to the home page. */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              {/* 404 catch-all. public/_redirects serves unknown URLs with HTTP 404;
                  add a 200 rule there for every new route, or a 301 for a route that
                  only redirects (tests/route-coverage.test.cjs). */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          {/* The chat button, on every page but the ones it lists itself */}
          <FloatingAssistant />
        </Router>
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;
