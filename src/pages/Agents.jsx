import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import AgentRun from '../components/home/AgentRun';
import { RUN_DATE, agents, between, changes, checked } from '../data/agentRun';
import '../styles/home.css';
import '../styles/agents.css';

const site = 'https://github.com/azoni-ai/azoni-website';
const fab = 'https://github.com/azoni/fab-stats';

function Out({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}<span className="sr-only"> (opens in a new tab)</span></a>;
}

// Everything on this page is something a visitor can open: the pull requests of the
// day in the chart, or the public code of the products. Update it when they change.
export default function Agents() {
  return <Layout>
    <Seo title="How I build with agents" path="/agents" description="Agents write most of my code, other agents check it, and I decide what goes live. One real day of it, agent by agent, and the rules I work by." />
    <div className="home agents">
      <section className="home-top">
        <div className="home-intro">
          <h1>How I build with agents</h1>
          <p className="home-who">Claude Code does most of the typing, with some Codex. I decide what to build, set the rules, and say what goes live. This is one real day of it.</p>
        </div>
        <AgentRun>
          <p className="run-note">{RUN_DATE}: {agents.length} agents worked on three changes to this site. Six wrote code, and {checked} only checked it. A lead agent, not counted here, planned the day with me and wrote the scripts that ran the others. The dots skip the afternoon, when none of them ran. Pick any bar to see what that agent did, or <a href="#every-agent">read all {agents.length}</a>.</p>
        </AgentRun>
      </section>

      <section className="agents-caught" aria-labelledby="caught-heading">
        <h2 id="caught-heading">What the checkers caught</h2>
        <ol>
          <li>
            <p className="agents-when">9:03 AM, before anyone saw it</p>
            <h3>Tests that couldn’t fail</h3>
            <p>One review found a test that still passed when the code behind it was broken. The next agent fixed it, then broke the code on purpose to see the test fail. A second review found another one. <Out href={`${site}/pull/23`}>The pull request</Out> lists the deliberate breaks.</p>
          </li>
          <li>
            <p className="agents-when">11:18 AM, on the preview</p>
            <h3>A way past a new filter</h3>
            <p>Commit ids on <Link to="/live">this site’s code page</Link> link to GitHub, and a new filter should let only real commit pages through. A checker made up some data and got another address past it. A second agent tried to prove that finding wrong and couldn’t. <Out href={`${site}/commit/35186d7`}>The lead agent’s fix</Out> went in at 12:35, with tests for the cases the filter had missed.</p>
          </li>
          <li>
            <p className="agents-when">7:17 PM, on the live site</p>
            <h3>A bug that was already there</h3>
            <p>After release, a checker printed the home page and the GitHub chart came out empty. Another agent showed that the bug was older than that day’s changes. <Out href={`${site}/pull/26`}>The fix</Out> went live the next morning.</p>
          </li>
        </ol>
      </section>

      <section className="agents-rules" aria-labelledby="rules-heading">
        <h2 id="rules-heading">The rules</h2>
        <ul>
          <li><h3>Nobody checks their own work</h3><p>The agent that wrote the code never reviews it. When a checker reports a problem, another agent first tries to prove it wrong.</p></li>
          <li><h3>A test has to fail before I trust it</h3><p>Agents break the code on purpose and watch the test catch it. A test that can’t fail isn’t checking anything.</p></li>
          <li><h3>Nothing goes live without my yes</h3><p>Agents stop at a preview. I look at it and decide.</p></li>
          <li><h3>Each change gets its own copy of the code</h3><p>Each one is a git worktree, so three agents can build at the same time without getting in each other’s way.</p></li>
          <li><h3>Agents don’t delete my files</h3><p>They print the command, and I run it.</p></li>
          <li><h3>Small changes stay small</h3><p>A wording fix gets one build and one look in a browser. A day like this one is for changes that can break something.</p></li>
        </ul>
      </section>

      <section className="agents-products" aria-labelledby="products-heading">
        <h2 id="products-heading">The same thinking in what I ship</h2>
        <ul>
          <li><h3>Code does the math</h3><p>FaB Stats’ assistant runs on Claude with <Out href={`${fab}/tree/main/netlify/functions/lib/agent`}>five read-only tools</Out>. Code works out the win rates, and Claude explains them.</p></li>
          <li><h3>The sign-in decides whose data opens</h3><p>The player’s ID never comes from <Out href={`${fab}#how-ai-is-used`}>the question or from Claude</Out>, so asking nicely doesn’t open someone else’s matches.</p></li>
          <li><h3>Code adds the links</h3><p>On <Link to="/projects/old-ways-today">Old Ways Today</Link>, the AI names products and my code adds the links.</p></li>
          <li><h3>It says when it doesn’t know</h3><p><Link to="/chat">This site’s assistant</Link> is told to answer only from records I wrote or checked. <Link to="/projects/azoni-ai">How it works</Link></p></li>
          <li><h3>Each key opens only what it should</h3><p>My agents and apps share <Out href="https://github.com/azoni/azoni-mcp">one tool server</Out>. Its tests try every tool with every key.</p></li>
          <li><h3>Limits live in code</h3><p>A player gets 10 questions a day by default, and each question gets at most five rounds of tools. For my own usage, I wrote <Out href="https://github.com/azoni/claude-usage-meter">a meter</Out>.</p></li>
        </ul>
      </section>

      <section className="agents-every" id="every-agent" aria-labelledby="every-heading">
        <h2 id="every-heading">Every agent that day</h2>
        <p>Pacific time, from the log Claude Code kept of the run.</p>
        <div>
          {changes.map(({ name, pull, href, agents: team }) => (
            <section key={pull} aria-labelledby={`pull-${pull}`}>
              <h3 id={`pull-${pull}`}>{name}</h3>
              <p><Out href={href}>Pull request {pull}</Out></p>
              <ol>
                {team.map((agent) => <li key={`${agent.from}${agent.row || 0}`} className={`is-${agent.did}`}><b>{agent.step}, {between(agent)}</b> {agent.note}</li>)}
              </ol>
            </section>
          ))}
        </div>
      </section>

      <section className="agents-end">
        <p className="home-links"><Link to="/projects">See my work</Link><Link to="/live">Browse the commits</Link><Link to="/services">Work with me on this</Link></p>
      </section>
    </div>
  </Layout>;
}
