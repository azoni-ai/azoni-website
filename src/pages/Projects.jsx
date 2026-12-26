import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import ProductCard from '../components/ProductCard';
import WorkPreview from '../components/WorkPreview';
import { useProjects } from '../hooks/useProjects';
import { getWorkGroups, proofLine } from '../data/projects';
import { selectedExperienceIds, selectedWorkIds, workStories } from '../data/workStories';
import { experience } from '../data/profile';
import { resumePath } from '../data/consulting';
import keepNamesTogether from '../utils/keepNamesTogether';
import '../styles/products-warm.css';
import '../styles/projects-warm.css';

const employers = selectedExperienceIds.map((id) => experience.find((entry) => entry.id === id));

// One of the leading entries: an employer, which opens its part of About, or a project.
function Story({ id, to, title, summary, proof, meta, live, priority }) {
  const story = workStories[id];
  return <article className="projects-story">
    <Link to={to} className="projects-story-main">
      <WorkPreview story={story} showCaption={false} priority={priority} />
      <p className="projects-story-label">{story.label}</p>
      <div className="projects-story-heading"><h3>{title}</h3><ArrowRight size={20} aria-hidden="true" /></div>
      <p className="projects-story-description">{keepNamesTogether(summary)}</p>
      {proof && <p className="projects-story-proof">{proof}</p>}
    </Link>
    <div className="projects-story-links"><span>{meta}</span>{live && <a href={live} target="_blank" rel="noopener noreferrer" className="projects-live-link" aria-label={`Visit ${title} website (opens in a new tab)`}>Visit website <ArrowUpRight size={15} aria-hidden="true" /></a>}</div>
  </article>;
}

export default function Projects() {
  const { allProjects } = useProjects('all');
  const groups = getWorkGroups(allProjects);
  const featured = selectedWorkIds.map((id) => groups.featured.find((project) => project.id === id)).filter(Boolean);

  return (
    <Layout>
      <Seo title="Work" description="Work by Charlton Smith at T-Mobile and Capital One, the ventures Dustbunny and OLI Fitness, and the products Charlton builds and runs now, such as FaB Stats." path="/projects" />
      <div className="projects-page">
        <div className="projects-page-inner">
          <header className="projects-page-header">
            <h1 className="projects-heading">What I’ve built</h1>
            <p className="projects-tagline">My work at <span className="projects-nowrap">T-Mobile</span> and Capital One, two ventures I started, and the products I build and run today. Agents write most of my code now, and <Link to="/agents">here’s how that works</Link>.</p>
          </header>

          <section className="projects-selected" aria-labelledby="projects-selected-heading">
            <h2 id="projects-selected-heading" className="projects-section-title">Selected work</h2>
            <div className="projects-selected-grid">
              {employers.map(({ id, title, company, period, summary }) => <Story key={id} id={id} to={`/about#${id}`} title={company} summary={summary} meta={`${title} · ${period}`} priority />)}
              {featured.map((project) => <Story
                key={project.id} id={project.id} to={`/projects/${project.id}`} title={project.title}
                summary={workStories[project.id].summary} proof={proofLine(project.proof)}
                meta={[project.facts?.role || 'Solo', project.facts?.years].filter(Boolean).join(' · ')}
                live={/^https:\/\/azoni\.ai(\/|$)/.test(project.links?.live) ? null : project.links?.live}
              />)}
            </div>
          </section>

          <section className="projects-list" id="other-work" aria-labelledby="projects-other-heading">
            <h2 id="projects-other-heading" className="projects-section-title">More projects</h2>
            <div className="product-grid">{groups.other.map((project) => <ProductCard key={project.id} project={project} />)}</div>
          </section>

          <section className="projects-atwork" aria-labelledby="projects-atwork-heading">
            <div>
              <h2 id="projects-atwork-heading">The full history</h2>
              <p>My current principal engineering role is on my About page, and my work since 2016 is on my resume.</p>
            </div>
            <div className="projects-atwork-links">
              <Link to="/about#experience" className="projects-atwork-link">Experience <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to={resumePath} className="projects-atwork-link">Resume <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
