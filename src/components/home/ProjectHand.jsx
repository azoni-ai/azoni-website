import React from 'react';
import { Link } from 'react-router-dom';
import { cardArt } from './cardArt';
import { fabStatsProof, hand } from '../../data/timeline';

const FACTS = { 'fab-stats': `${fabStatsProof.matches.toLocaleString('en-US')} matches` };

// The projects, held like a hand of cards. Each card is one link. On phones the
// hand becomes a row you swipe, starting from the middle of the hand.
export default function ProjectHand() {
  const middle = (hand.length - 1) / 2;
  return (
    <ul className="hand" aria-label="Projects">
      {hand.map(({ art, name, line, fact, to, href, table, ink }, i) => {
        const face = (
          <>
            <b className="hand-name">{name}</b>
            <svg viewBox="0 0 240 220" aria-hidden="true">{cardArt[art]}</svg>
            <span className="hand-line">{line}</span>
            <span className="hand-fact">{FACTS[art] || fact}</span>
          </>
        );
        const look = { className: 'hand-card', style: { background: table, color: ink } };
        return (
          <li key={art} className={i > middle ? 'is-right' : i === middle ? 'is-middle' : undefined} style={{ '--turn': i - middle, '--lift': hand.length - Math.abs(i - middle) }}>
            {to ? <Link to={to} {...look}>{face}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" {...look}>{face}<span className="sr-only"> (opens in a new tab)</span></a>}
          </li>
        );
      })}
    </ul>
  );
}
