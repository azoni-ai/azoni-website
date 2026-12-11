import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import CommitSkyline from '../components/home/CommitSkyline';
import useGithubStats from '../hooks/useGithubStats';
import { getCommitAttribution, getContributionTiles, getDailyContributions } from '../utils/githubTelemetry';
import { PROOF_CHECKED, fabStatsProof, timeline } from '../data/timeline';
import { resumePath } from '../data/consulting';
import '../styles/home.css';

const count = (n) => n.toLocaleString('en-US');

function Out({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${children} (opens in a new tab)`}>{children}</a>;
}

function Work({ entry: { name, summary, link, image } }) {
  const body = <><img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" /><h3>{name}</h3><p>{summary}</p><span>{link.label}</span></>;
  return link.to
    ? <Link className="work-item" to={link.to}>{body}</Link>
    : <a className="work-item" href={link.href} target="_blank" rel="noopener noreferrer">{body}</a>;
}

export default function Home() {
  const { githubStats, loading } = useGithubStats();
  const tiles = getContributionTiles(githubStats);
  const unavailable = !loading && tiles.some(({ value }) => value == null);
  const attribution = getCommitAttribution(githubStats);
  const tagged = attribution?.segments.filter(({ key }) => key === 'claude' || key === 'both').reduce((sum, { value }) => sum + value, 0);

  return <Layout>
    <Seo path="/" description="I build software people use, and I keep it running. Principal software engineer in the Seattle area." />
    <div className="home">
      <section className="home-top">
        <h1><span>I build software people use,</span> <span>and I keep it running.</span></h1>
        <p className="home-who">I’m Charlton Smith, a principal software engineer in the Seattle area. I started using AI in 2024 and have rebuilt all my workflows around it.</p>
        <CommitSkyline daily={getDailyContributions(githubStats)} />
      </section>

      <section className="home-github" aria-label="GitHub activity" aria-busy={loading}>
        <dl>
          {tiles.map(({ key, label, value }) => (
            <div key={key}>
              <dt>{key === 'today' ? 'contributions today' : label}</dt>
              <dd>{value != null ? count(value) : <span aria-label={loading ? 'Loading' : 'Unavailable'}>&ndash;</span>}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p>That white edge is my past year on GitHub, one step per day, private repositories included.{attribution && ` Claude Code is tagged on ${count(tagged)} of ${count(attribution.sampleSize)} recent commits I sampled from my public projects.`}{unavailable && ' GitHub isn’t answering right now, so the totals are missing.'}</p>
          <p className="home-links"><Link to="/live?view=commits">Browse the commits</Link><Out href="https://github.com/azoni">GitHub profile</Out></p>
        </div>
      </section>

      <section className="home-work" aria-labelledby="work-heading">
        <h2 id="work-heading">What I work on</h2>
        <div className="work-grid">{timeline.filter(({ image }) => image).map((entry) => <Work key={entry.id} entry={entry} />)}</div>
        <p className="home-more">I also run <Link to="/projects/row-crew">Row Crew</Link>, <Link to="/projects/bench-only">Bench Only</Link> and <Link to="/projects/embedroute">EmbedRoute</Link>. <Link to="/projects">See all my work</Link></p>
      </section>

      <section className="home-ai" aria-labelledby="ai-heading">
        <h2 id="ai-heading">AI work you can check</h2>
        <ol>
          <li>
            <h3>December 2024</h3>
            <p>I wrote crypto scripts for OpenSea, Flashbots and Solana, and built a GPT-4 chat app in the same weeks. By March I had a Discord assistant that read my calendar, summarized files and remembered facts about people.</p>
            <p className="home-links"><Out href="https://github.com/azoni/azoniAi-discord">What the Discord assistant did</Out></p>
          </li>
          <li>
            <h3>April 2025</h3>
            <p>This site’s assistant went live. Since January 2026 it has searched my records with embeddings. I told it to answer only from records I wrote or checked, and to say when it doesn’t know.</p>
            <p className="home-links"><Link to="/chat">Ask it something</Link><Out href="https://github.com/azoni-ai/azoni-website/commit/a11ce67">The first retrieval code</Out></p>
          </li>
          <li>
            <h3>January 2026</h3>
            <p>I moved my agents’ tools onto one server I wrote, so access and rate limits live in one place.</p>
            <p className="home-links"><Out href="https://github.com/azoni/azoni-mcp">Agent tool server code</Out></p>
          </li>
          <li>
            <h3>February 2026</h3>
            <p>FaB Stats was an empty template on the 23rd. It now tracks {count(fabStatsProof.matches)} matches, and Claude co-authored {count(fabStatsProof.withClaude)} of its {count(fabStatsProof.commits)} commits, counted {PROOF_CHECKED} without merges.</p>
            <p className="home-links"><Out href="https://github.com/azoni/fab-stats/commits">Every FaB Stats commit</Out><Out href="https://www.fabstats.net">Open FaB Stats</Out></p>
          </li>
          <li>
            <h3>November 2026</h3>
            <p>I published a Claude Code plugin that shows how much of your Claude plan you’ve used and when it resets.</p>
            <p className="home-links"><Out href="https://github.com/azoni/claude-usage-meter">Install the usage meter</Out></p>
          </li>
        </ol>
      </section>

      <section className="home-before" aria-labelledby="before-heading">
        <h2 id="before-heading">Before that</h2>
        <div>
          <p>I was a senior software engineer at Capital One, building test automation in Python on AWS. Earlier I ran <Link to="/projects/dustbunny">Dustbunny</Link>, an NFT bidding bot that made 2,500 requests a minute, and spent four years at T-Mobile, where one tool I built cut a team’s manual work by about 80%. I started out co-founding <Link to="/projects/oli-fitness">OLI Fitness</Link> in college, and we published our work at ACM CHI 2017.</p>
          <p className="home-links"><Link to="/about">More about me</Link><Link to={resumePath}>Resume</Link></p>
        </div>
      </section>
    </div>
  </Layout>;
}
