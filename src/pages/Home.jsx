import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import AgentRun from '../components/home/AgentRun';
import ProjectHand from '../components/home/ProjectHand';
import YearOfDots from '../components/home/YearOfDots';
import { cardArt } from '../components/home/cardArt';
import useGithubStats from '../hooks/useGithubStats';
import keepNamesTogether from '../utils/keepNamesTogether';
import { commitSplitOf, getCommitAttribution, getContributionTiles, getDailyContributions, isShownCommit } from '../utils/githubTelemetry';
import { RUN_DATE, agents, checked } from '../data/agentRun';
import { PROOF_CHECKED, fabStatsProof, homeSections, running, smaller } from '../data/timeline';
import { resumePath } from '../data/consulting';
import '../styles/home.css';

const count = (n) => n.toLocaleString('en-US');

function Out({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}<span className="sr-only"> (opens in a new tab)</span></a>;
}

export default function Home() {
  const { githubStats, loading } = useGithubStats();
  const tiles = getContributionTiles(githubStats);
  const daily = getDailyContributions(githubStats);
  const unavailable = !loading && tiles.some(({ value }) => value == null);
  // Counted from the commits /live lists, so both pages give the same figure.
  const shownCommits = Array.isArray(githubStats?.recentCommits) ? githubStats.recentCommits.filter(isShownCommit) : [];
  const attribution = getCommitAttribution(githubStats && { ...githubStats, commitSplit: commitSplitOf(shownCommits) });
  const tagged = attribution?.segments.filter(({ key }) => key === 'claude' || key === 'both').reduce((sum, { value }) => sum + value, 0);

  return <Layout>
    <Seo path="/" description="I build software people use, and I keep it running. Agents write most of my code, and I decide what goes live. Principal AI engineer in the Seattle area." />
    <div className="home">
      <section className="home-top">
        <div className="home-intro">
          <div>
            <h1>Charlton Smith</h1>
            <p className="home-role">Principal AI engineer in the Seattle area</p>
          </div>
          <p className="home-who">I build software people use, and I keep it running. Since 2024 I’ve built AI assistants, agents and developer tools, and rebuilt all my workflows around AI.</p>
        </div>
        <AgentRun>
          <p className="run-note">{RUN_DATE}: {agents.length} agents worked on three changes to this site. Six wrote code, and {checked} only checked it. <Link to="/agents">How I build with agents</Link></p>
        </AgentRun>
        <ProjectHand />
      </section>

      <section className="home-github" aria-labelledby="github-heading" aria-busy={loading}>
        <div className="github-intro">
          <p className="home-wordmark" aria-hidden="true">azoni<b>.</b></p>
          <div>
            <h2 id="github-heading">One dot for every day, sized by my GitHub contributions</h2>
            <p>Private work is counted too. A small card marks the day a project got its first commit. <Link to="/live?view=commits">Browse the commits</Link></p>
            <dl>
              {tiles.map(({ key, label, value }) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{value != null ? count(value) : <span role="img" aria-label={loading ? 'Loading' : 'Unavailable'}>&ndash;</span>}</dd>
                </div>
              ))}
            </dl>
            {unavailable && <p>GitHub isn’t answering right now, so some numbers are missing.</p>}
            {!loading && !unavailable && !daily && <p>The daily numbers didn’t come through this time, so the dots are missing.</p>}
          </div>
        </div>
        <YearOfDots daily={daily} loading={loading} />
      </section>

      <section className="home-ai" aria-labelledby="ai-heading">
        <h2 id="ai-heading">AI work you can check</h2>
        {attribution && <p>Claude Code is tagged on {count(tagged)} of {count(attribution.sampleSize)} recent commits I sampled from my public projects.</p>}
        <ol className="ai-years">
          <li>
            <h3>2024</h3>
            <ul>
              <li>
                <h4>My first AI apps</h4>
                <p>In December I built a GPT-4 chat app, in the same weeks as crypto scripts for OpenSea, Flashbots and Solana. By March 2025 I had <Out href="https://github.com/azoni/azoniAi-discord">a Discord assistant</Out> that read my calendar, summarized files and remembered facts about people.</p>
              </li>
            </ul>
          </li>
          <li>
            <h3>2025</h3>
            <ul>
              <li>
                <h4>An assistant for this site</h4>
                <p><Link to="/chat">It went live</Link> in April. Since January 2026 it has <Out href="https://github.com/azoni-ai/azoni-website/commit/a11ce67">searched my records with embeddings</Out>. I told it to answer only from records I wrote or checked, and to say when it doesn’t know.</p>
              </li>
            </ul>
          </li>
          <li>
            <h3>2026</h3>
            <ul>
              <li>
                <h4>One server for my agents’ tools</h4>
                <p>In January I moved them onto <Out href="https://github.com/azoni/azoni-mcp">a server I wrote</Out>, so access and rate limits live in one place.</p>
              </li>
              <li>
                <h4>FaB Stats, mostly written with Claude</h4>
                <p>It was an empty template on February 23. It now tracks {count(fabStatsProof.matches)} matches, and Claude co-authored {count(fabStatsProof.withClaude)} of its {count(fabStatsProof.commits)} commits, counted {PROOF_CHECKED} without merges. <Out href="https://github.com/azoni/fab-stats/commits">Every one is public</Out>.</p>
              </li>
              <li>
                <h4>An assistant that reads your matches</h4>
                <p><Out href="https://github.com/azoni/fab-stats/tree/main/netlify/functions/lib/agent">I built it into FaB Stats</Out> in June and opened the beta to players at the end of August. Code does the math, and Claude explains the result.</p>
              </li>
              <li>
                <h4>A usage meter for Claude Code</h4>
                <p>In November I published <Out href="https://github.com/azoni/claude-usage-meter">a plugin</Out> that shows how much of your Claude plan you’ve used and when it resets.</p>
              </li>
            </ul>
          </li>
        </ol>
      </section>

      {homeSections.running && <section className="home-running" aria-labelledby="running-heading">
        <h2 id="running-heading">See them running</h2>
        <ul>
          {running.map(({ site, href, image, alt }) => (
            <li key={site}><a href={href} target="_blank" rel="noopener noreferrer"><img src={image} alt={alt} width="1280" height="481" loading="lazy" /><span>{site}</span><span className="sr-only"> (opens in a new tab)</span></a></li>
          ))}
        </ul>
      </section>}

      {homeSections.smaller && <section className="home-smaller" aria-labelledby="smaller-heading">
        <h2 id="smaller-heading">Smaller projects</h2>
        <ul>
          {smaller.map(({ art, name, line, to, href }) => {
            const body = <><svg viewBox="0 0 240 220" aria-hidden="true">{cardArt[art]}</svg><b>{name}</b><span>{line}</span></>;
            return <li key={art}>{to ? <Link to={to}>{body}</Link> : <a href={href} target="_blank" rel="noopener noreferrer">{body}<span className="sr-only"> (opens in a new tab)</span></a>}</li>;
          })}
        </ul>
        <p className="home-links"><Link to="/projects">See all my work</Link><Link to="/projects/embedroute">How I built EmbedRoute</Link></p>
      </section>}

      <section className="home-before home-split" aria-labelledby="before-heading">
        <h2 id="before-heading">Where it started</h2>
        <div>
          <p>I studied computer science at the University of Washington Tacoma and spent my weekends at hackathons. <Link to="/projects/hashmaps">HashMaps</Link>{keepNamesTogether(', an auto-hashtag tool, took first place at the T-Mobile Big Data Hackathon. I finished my master’s in software engineering while working full-time at T-Mobile.')}</p>
          <p className="home-links"><Link to="/projects">See all my work</Link><Link to="/about">More about me</Link><Link to={resumePath}>Resume</Link><Out href="https://github.com/azoni">GitHub profile</Out></p>
        </div>
      </section>
    </div>
  </Layout>;
}
