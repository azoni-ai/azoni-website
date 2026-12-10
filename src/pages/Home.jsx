import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import Timeline from '../components/home/Timeline';
import useGithubStats from '../hooks/useGithubStats';
import { getContributionTiles } from '../utils/githubTelemetry';
import { PROOF_CHECKED, fabStatsProof } from '../data/timeline';
import '../styles/home-timeline.css';

const count = (n) => n.toLocaleString('en-US');

function Out({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${children} (opens in a new tab)`}>{children}</a>;
}

export default function Home() {
  const { githubStats } = useGithubStats();
  // Account-wide, so private repositories count here and not in the chart.
  const thisYear = getContributionTiles(githubStats).find(({ key }) => key === 'thisYear');

  return <Layout>
    <Seo path="/" description="I build software people use, and I keep it running. Principal software engineer in the Seattle area." />
    <div className="home">
      <header className="home-intro">
        <h1><span>I build software people use,</span> <span>and I keep it running.</span></h1>
        <p>Principal software engineer in the Seattle area. I started using AI in 2024 and have rebuilt all my workflows around it.</p>
      </header>

      <Timeline />

      <section className="proof" aria-labelledby="proof-heading">
        <h2 id="proof-heading">Check my AI work yourself</h2>
        <dl>
          <div>
            <dt>FaB Stats</dt>
            <dd>
              <p>It was an empty template on February 23, 2026. Today it tracks {count(fabStatsProof.matches)} matches. Claude co-authored {count(fabStatsProof.withClaude)} of its {count(fabStatsProof.commits)} commits, and the whole history is public.</p>
              <p className="proof-links"><Out href="https://github.com/azoni/fab-stats/commits">Read the commits</Out><Out href="https://www.fabstats.net">Open FaB Stats</Out></p>
            </dd>
          </div>
          <div>
            <dt>Claude usage meter</dt>
            <dd>
              <p>My plugin for Claude Code. It shows how much of your Claude plan you’ve used and when it resets, right above the prompt.</p>
              <p className="proof-links"><Out href="https://github.com/azoni/claude-usage-meter">Install it from GitHub</Out></p>
            </dd>
          </div>
          <div>
            <dt>Agent tool server</dt>
            <dd>
              <p>Since January 2026 my agents have got their data from one server I wrote, so access and rate limits live in one place.</p>
              <p className="proof-links"><Out href="https://github.com/azoni/azoni-mcp">Read the code</Out></p>
            </dd>
          </div>
          <div>
            <dt>This site’s assistant</dt>
            <dd>
              <p>It went live in April 2025 and has searched my records with embeddings since January 2026. I told it to answer only from records I wrote or checked, and to say when it doesn’t know.</p>
              <p className="proof-links"><Link to="/chat">Ask it something</Link><Out href="https://github.com/azoni-ai/azoni-website/commit/a11ce67">Read the first retrieval code</Out></p>
            </dd>
          </div>
        </dl>
        <p className="proof-note">Counted {PROOF_CHECKED}, without merge commits. {thisYear?.value != null && <>With private repositories, my GitHub total {thisYear.label} is <Link to="/live?view=commits">{count(thisYear.value)} contributions</Link>. </>}I also run <Link to="/projects/row-crew">Row Crew</Link>, <Link to="/projects/bench-only">Bench Only</Link> and <Link to="/projects/embedroute">EmbedRoute</Link>.</p>
      </section>
    </div>
  </Layout>;
}
