import React, { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import SecondaryPageLinks from '../components/SecondaryPageLinks';
import Leaderboard from './Leaderboard';
import Activity from './Activity';
import Commits from './Commits';
import HowThisSiteRuns from '../components/home/HowThisSiteRuns';
import '../styles/live-warm.css';

// The views this page can show. A `hidden` view keeps its component but can't
// be opened: a ?view= value that isn't a visible view (missing, unknown or
// hidden) opens the first visible one, and the tab list shows only when two or
// more views are visible. Only code changes is visible now; removing `hidden`
// brings a view back. Only the active view mounts, so the others' fetches don't run.

const VIEWS = [
  { key: 'traffic', label: 'Usage', blurb: 'Install, server and visit counts for the products I run.', hidden: true },
  { key: 'commits', label: 'Code changes', blurb: 'GitHub contribution totals for my whole account, private work included, and recent commits from my public projects.' },
  { key: 'activity', label: 'Agent operations', blurb: 'Aggregate usage and operational totals from the agent services.', hidden: true },
  { key: 'stack', label: 'How it runs', blurb: 'The agents and infrastructure behind this site.', hidden: true },
];
const VISIBLE = VIEWS.filter((v) => !v.hidden);
const SHOW_TABS = VISIBLE.length >= 2;

export default function Live() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('view');
  const view = VISIBLE.some((v) => v.key === requested) ? requested : VISIBLE[0].key;

  const select = useCallback(
    (key) => {
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set('view', key);
        return next;
      }, { replace: true });
    },
    [setParams]
  );

  const active = VISIBLE.find((v) => v.key === view);
  const onTabKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % VISIBLE.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index + VISIBLE.length - 1) % VISIBLE.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = VISIBLE.length - 1;
    else return;
    event.preventDefault();
    select(VISIBLE[nextIndex].key);
    document.getElementById(`live-tab-${VISIBLE[nextIndex].key}`)?.focus();
  };

  // With one visible view there are no tabs, and the intro line says what it shows.
  const panelProps = SHOW_TABS
    ? { role: 'tabpanel', 'aria-labelledby': `live-tab-${view}`, tabIndex: 0 }
    : {};

  return (
    <Layout>
      <Seo
        title="Code changes"
        description="Charlton Smith's GitHub contribution totals across the whole account, private work included, and recent commits from public projects."
        path="/live"
      />
      <div className="live-page secondary-page">
        <div className="live-header-wrap">
          <header className="live-header">
            <h1 className="live-heading">Code changes</h1>
            <p className="live-lede">GitHub contribution totals for my whole account, private work included, and recent commits from my public projects.</p>
            <SecondaryPageLinks compact />
            {SHOW_TABS && (
              <>
                <nav className="live-tabs" role="tablist" aria-label="Live views">
                  {VISIBLE.map((v, index) => (
                    <button
                      key={v.key}
                      id={`live-tab-${v.key}`}
                      type="button"
                      role="tab"
                      aria-selected={view === v.key}
                      aria-controls="live-view-panel"
                      tabIndex={view === v.key ? 0 : -1}
                      onKeyDown={(event) => onTabKeyDown(event, index)}
                      className={`live-tab${view === v.key ? ' is-active' : ''}`}
                      onClick={() => select(v.key)}
                    >
                      {v.label}
                    </button>
                  ))}
                </nav>
                <p className="live-viewnote">{active.blurb}</p>
              </>
            )}
          </header>
        </div>

        <div className="live-body" id="live-view-panel" {...panelProps}>
          {view === 'traffic' && <Leaderboard embedded />}
          {view === 'commits' && <Commits embedded withCommitStats />}
          {view === 'activity' && <div className="live-panel"><Activity embedded /></div>}
          {view === 'stack' && <div className="live-panel"><HowThisSiteRuns /></div>}
        </div>
      </div>
    </Layout>
  );
}
