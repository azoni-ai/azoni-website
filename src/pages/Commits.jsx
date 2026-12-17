import React, { useState, useEffect, useMemo } from 'react';
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';
import CommitStats from '../components/home/CommitStats';
import { GITHUB_STATS_URL, PUBLIC_FEED_SCOPE, commitSplitOf, getContributionDate, getContributionTiles, isContributionPayload, isShownCommit, isShownRepository } from '../utils/githubTelemetry';
import '../styles/commits.css';
import '../styles/commits-warm.css';

// Which repos and commits this page lists is set in githubTelemetry.js, so the
// home page counts the same commits. The AI-tag split under the totals is
// counted from the listed commits; the contribution totals are account-wide.
export { HIDDEN_MESSAGE, SHOWN_REPOSITORIES } from '../utils/githubTelemetry';

// Map repo names to live sites
export const REPO_TO_SITE = {
  'azoni-website': 'https://azoni.ai',
  'fab-stats': 'https://fabstats.net',
  'old-ways-today': 'https://oldwaystoday.com',
  'tcgdoku': 'https://tcgdoku.netlify.app',
  'dumarket': 'https://dumarket.netlify.app',
  'kalshi': 'https://kalshi.netlify.app',
  'benchonly': 'https://benchpressonly.com',
  'embedroute': 'https://www.embedroute.com',
};

// Repo colors for visual distinction
const REPO_COLORS = {
  'azoni-website': '#3b82f6',
  'benchonly': '#4ade80',
  'rowing-tracker': '#22d3ee',
  'old-ways-today': '#fb923c',
  'spell-brigade': '#9b5de5',
  'embedroute': '#f472b6',
  'tcgdoku': '#fbbf24',
  'dumarket': '#a78bfa',
  'kalshi': '#34d399',
};

// The feed shows this many commits; the rest are a link away on GitHub.
const COMMIT_LIMIT = 30;
const GITHUB_PROFILE = 'https://github.com/azoni';

// A listed commit's id links to the commit's own page on GitHub: the address
// must be exactly https://github.com/<owner>/<repo>/commit/<sha>, with a sha
// that starts with the id shown. Private commits, and any other address
// (another commit, extra path or query, '..' steps), stay plain text.
const GITHUB_NAME = /^(?!\.\.?$)[\w.-]+$/;
const HEX_SHA = /^[0-9a-f]{7,40}$/i;

export const commitUrlOf = (commit) => {
  if (commit?.isPrivate !== false) return null;
  const { owner, repo, sha, url } = commit;
  if (![owner, repo, sha, url].every((value) => typeof value === 'string')) return null;
  if (!GITHUB_NAME.test(owner) || !GITHUB_NAME.test(repo) || !HEX_SHA.test(sha)) return null;
  const page = `https://github.com/${owner}/${repo}/commit/`;
  const pageSha = url.startsWith(page) ? url.slice(page.length) : '';
  return HEX_SHA.test(pageSha) && pageSha.toLowerCase().startsWith(sha.toLowerCase()) ? url : null;
};

const CommitId = ({ commit }) => {
  const id = commit.sha.slice(0, 7);
  const url = commitUrlOf(commit);
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Commit ${id} on GitHub (opens in a new tab)`}>{id}</a>
  ) : id;
};

// withCommitStats swaps the plain totals for the CommitStats band (totals plus
// the AI-tag split), which moved here from the home page.
const Commits = ({ embedded = false, withCommitStats = false }) => {
  const [githubStats, setGithubStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [repoFilter, setRepoFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const fetchGithubStats = async () => {
      try {
        const res = await fetch(GITHUB_STATS_URL, { signal: controller.signal });
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;
        const data = await res.json();
        if (active && !data.error && isContributionPayload(data)) {
          const hasPublicFeed = data.feedScope === PUBLIC_FEED_SCOPE && data.feedAvailable === true;
          const recentCommits = hasPublicFeed && Array.isArray(data.recentCommits) ? data.recentCommits.filter(isShownCommit) : [];
          setGithubStats({ ...data,
            recentCommits,
            repos: hasPublicFeed && Array.isArray(data.repos) ? data.repos.filter((repo) => repo?.isPrivate === false && isShownRepository(`${repo.owner}/${repo.name}`)) : [],
            commitSplit: commitSplitOf(recentCommits),
          });
        }
      } catch (_err) {
        // The unavailable state below stays distinct from an empty public feed.
      } finally {
        clearTimeout(timeout);
        if (active) setLoading(false);
      }
    };
    fetchGithubStats();
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  // Get repo list from API (includes all repos, even those without recent commits)
  const repos = useMemo(() => {
    if (githubStats?.repos) return githubStats.repos.map(r => r.name);
    // Fallback: derive from commits
    if (!githubStats?.recentCommits) return [];
    const repoSet = new Set(githubStats.recentCommits.map(c => c.repo));
    return Array.from(repoSet).sort();
  }, [githubStats]);

  // Filter commits
  const filteredCommits = useMemo(() => {
    if (!githubStats?.recentCommits) return [];
    return githubStats.recentCommits.filter(commit => {
      const matchesRepo = repoFilter === 'all' || commit.repo === repoFilter;
      const matchesSearch = !searchQuery || 
        commit.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
        commit.repo.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesRepo && matchesSearch;
    });
  }, [githubStats, repoFilter, searchQuery]);

  const visibleCommits = useMemo(() => filteredCommits.slice(0, COMMIT_LIMIT), [filteredCommits]);

  // Group commits by date
  const groupedCommits = useMemo(() => {
    const groups = {};
    visibleCommits.forEach(commit => {
      const date = new Date(commit.timestamp);
      const key = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(commit);
    });
    return groups;
  }, [visibleCommits]);

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const formatTimeAgo = (timestamp) => {
    const seconds = Math.floor((new Date() - new Date(timestamp)) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getRepoColor = (repo) => REPO_COLORS[repo] || '#888';
  const tiles = getContributionTiles(githubStats);
  const throughDate = getContributionDate(githubStats);
  const totalsUnavailable = !loading && tiles.some(({ value }) => value == null);
  const feedAvailable = githubStats?.feedScope === PUBLIC_FEED_SCOPE && githubStats.feedAvailable === true;

  const body = (
      <div className={`commits-page commits-page-warm${embedded ? ' is-embedded' : ''}`}>
        <div className="commits-container">
          {/* Header */}
          <div className="commits-page-header">
            {!embedded && (
            <div className="commits-title-section">
              <div className="commits-breadcrumb">
                <Link to="/" className="breadcrumb-link">Home</Link>
                <span className="breadcrumb-sep">/</span>
                <span className="breadcrumb-current">Commits</span>
              </div>
              <h1>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"/>
                  <line x1="3" y1="12" x2="9" y2="12"/>
                  <line x1="15" y1="12" x2="21" y2="12"/>
                </svg>
                Commits
              </h1>
              <p>My GitHub contributions and recent changes to public projects.</p>
            </div>
            )}

            {withCommitStats ? <CommitStats githubStats={githubStats} loading={loading} /> : (
            <section className="commits-contributions" aria-labelledby="commits-contributions-heading" aria-busy={loading}>
              <h2 id="commits-contributions-heading" className="commits-section-heading">Account-wide contributions</h2>
              <dl className="commits-stats-bar">
                {tiles.map((tile) => <div className="commits-stat" key={tile.key}>
                  <dd className="commits-stat-value">{loading ? <span className="commits-stat-status">Loading</span> : tile.value == null ? <span role="img" aria-label="Unavailable">&mdash;</span> : tile.value.toLocaleString()}</dd>
                  <dt className="commits-stat-label">{tile.label}</dt>
                </div>)}
              </dl>
              <p className="commits-scope-note"><a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GitHub contribution calendar</a> totals across my account. Reporting periods use Pacific time{throughDate ? `, through ${throughDate}` : ''}.</p>
              {totalsUnavailable && <p className="commits-scope-note" role="status">Contribution totals are temporarily unavailable.</p>}
            </section>
            )}

            <h2 className="commits-section-heading">Recent public commits</h2>
            <p className="commits-scope-note">The filters change this list only, not the totals above.</p>

            {/* Filters */}
            <div className="commits-controls">
              <div className="commits-repo-filters">
                <button
                  className={`repo-filter-btn ${repoFilter === 'all' ? 'active' : ''}`}
                  aria-pressed={repoFilter === 'all'}
                  onClick={() => setRepoFilter('all')}
                >
                  All repos
                </button>
                {repos.map(repo => (
                  <button
                    key={repo}
                    className={`repo-filter-btn ${repoFilter === repo ? 'active' : ''}`}
                    aria-pressed={repoFilter === repo}
                    style={{ '--repo-color': getRepoColor(repo) }}
                    onClick={() => setRepoFilter(repo)}
                  >
                    <span className="repo-dot" style={{ background: getRepoColor(repo) }}></span>
                    {repo}
                  </button>
                ))}
              </div>
              {/* A label, so a tap on the icon or the padding focuses the box. */}
              <label className="commits-search">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  aria-label="Search public commits"
                  placeholder="Search commits..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </label>
            </div>
          </div>

          {/* Commit list */}
          {loading ? (
            <div className="commits-loading">
              <div className="commits-loading-pulse"></div>
              <span>Loading commits...</span>
            </div>
          ) : !feedAvailable ? (
            <div className="commits-empty" role="status"><p>The public commit feed is temporarily unavailable.</p><a href="https://github.com/azoni" target="_blank" rel="noopener noreferrer">View GitHub &#8599;</a></div>
          ) : filteredCommits.length === 0 ? (
            <div className="commits-empty">
              <p>No recent commits{repoFilter !== 'all' ? ` for ${repoFilter}` : ''}{searchQuery ? ` matching "${searchQuery}"` : ''}</p>
              {repoFilter !== 'all' && githubStats?.repos && (() => {
                const repoInfo = githubStats.repos.find(r => r.name === repoFilter);
                return repoInfo?.pushedAt ? (
                  <p style={{ opacity: 0.5, fontSize: '0.85em', marginTop: '0.5rem' }}>
                    Last pushed: {new Date(repoInfo.pushedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                ) : null;
              })()}
            </div>
          ) : (
            <div className="commits-timeline">
              {Object.entries(groupedCommits).map(([date, commits]) => (
                <div key={date} className="commits-day-group">
                  <div className="commits-day-header">
                    <div className="commits-day-line"></div>
                    <span className="commits-day-label">{date}</span>
                    <span className="commits-day-count">{commits.length} commit{commits.length !== 1 ? 's' : ''}</span>
                  </div>

                  <div className="commits-day-list">
                    {commits.map((commit, i) => (
                      <div key={`${commit.sha}-${i}`} className="commit-item">
                        <div className="commit-timeline-dot" style={{ background: getRepoColor(commit.repo) }}></div>
                        <div className="commit-item-content">
                          <div className="commit-item-main">
                            <span className="commit-item-msg">{commit.message}</span>
                            <span className="commit-item-time">{formatTime(commit.timestamp)}</span>
                          </div>
                          <div className="commit-item-meta">
                            <span 
                              className="commit-item-repo"
                              style={{ '--repo-color': getRepoColor(commit.repo) }}
                            >
                              {commit.isPrivate ? (
                                <span>{commit.repo}</span>
                              ) : (
                                <a href={commit.repoUrl} target="_blank" rel="noopener noreferrer">{commit.repo}</a>
                              )}
                            </span>
                            {REPO_TO_SITE[commit.repo] && (
                              <a href={REPO_TO_SITE[commit.repo]} target="_blank" rel="noopener noreferrer" className="commit-item-live">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                  <polyline points="15 3 21 3 21 9"/>
                                  <line x1="10" y1="14" x2="21" y2="3"/>
                                </svg>
                                Live
                              </a>
                            )}
                            {commit.claudeCode && (
                              <span className="commit-item-claude">Claude Code</span>
                            )}
                            {commit.codexCode && (
                              <span className="commit-item-codex">Codex</span>
                            )}
                            {commit.branch && (
                              <span className="commit-item-branch">{commit.branch}</span>
                            )}
                            {commit.sha && (
                              <span className="commit-item-sha"><CommitId commit={commit} /></span>
                            )}
                            <span className="commit-item-ago">{formatTimeAgo(commit.timestamp)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <p className="commits-more">
                {filteredCommits.length > COMMIT_LIMIT ? `Showing the ${COMMIT_LIMIT} most recent of ${filteredCommits.length} commits. ` : ''}
                <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">See all my public work on GitHub &#8599;</a>
              </p>
            </div>
          )}
        </div>
      </div>
  );
  return embedded ? body : <Layout>{body}</Layout>;
};

export default Commits;
