import React from 'react';
import { Link } from 'react-router-dom';
import { axisYears, barSpan, publicContributions, timeline } from '../../data/timeline';

function StoryLink({ link }) {
  if (link.to) return <Link to={link.to}>{link.label}</Link>;
  return <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`}>{link.label}</a>;
}

const dates = ({ start, end }) => (end ? `${start[0]} to ${end[0]}` : `since ${start[0]}, still running`);

// One row per thing built. A row with no end date runs off the right edge of the
// page. Each row is a <details>, so it opens without JavaScript and from the keyboard.
export default function Timeline({ now = new Date() }) {
  const years = axisYears(now);
  const most = Math.max(...publicContributions.map(([, count]) => count));
  return (
    <section className="tl" aria-label="What I’ve built, 2016 to today">
      <div className="tl-years" aria-hidden="true">
        <span className="tl-key">Green is still running</span>
        <ol>{years.map(({ year, at }) => <li key={year} style={{ left: `${at * 100}%` }}>{year}</li>)}</ol>
      </div>

      {timeline.map((entry) => {
        const { from, to } = barSpan(entry, now);
        return (
          <details className={`tl-row${entry.end ? '' : ' is-running'}`} data-id={entry.id} key={entry.id} style={{ '--from': from, '--to': to }}>
            <summary>
              <span className="tl-name"><b>{entry.name}</b><span>{entry.what}</span><span className="tl-sr">, {dates(entry)}. </span></span>
              <span className="tl-track"><span className="tl-bar" /><span className="tl-fact">{entry.fact}</span></span>
            </summary>
            <div className={`tl-story${entry.image ? '' : ' tl-story--text'}`}>
              <div><p>{entry.story}</p>{entry.link && <p><StoryLink link={entry.link} /></p>}</div>
              {entry.image && <img src={entry.image.src} alt={entry.image.alt} width={entry.image.width} height={entry.image.height} loading="lazy" />}
            </div>
          </details>
        );
      })}

      <div className="tl-commits">
        <div className="tl-name"><b>GitHub contributions</b><span>My <a href="https://github.com/azoni" target="_blank" rel="noopener noreferrer" aria-label="public profile on GitHub (opens in a new tab)">public profile</a>, by year</span></div>
        <ol>
          {years.map(({ year, at }, index) => {
            const count = publicContributions.find(([y]) => y === year)?.[1];
            if (count == null) return null;
            return (
              <li key={year} style={{ left: `${at * 100}%`, width: `${((years[index + 1]?.at ?? 1) - at) * 100}%`, '--share': count / most }}>
                <span className="tl-sr">{year}: </span><span className="tl-count">{count.toLocaleString('en-US')}</span><span className="tl-column" aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
