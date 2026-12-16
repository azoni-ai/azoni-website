import React from 'react';
import { Link } from 'react-router-dom';
import { cardArt } from './cardArt';
import { fabStatsProof, hand } from '../../data/timeline';

const FACTS = { 'fab-stats': `${fabStatsProof.matches.toLocaleString('en-US')} matches` };

// The work, held like a hand of cards: each card lies over the right edge of the
// one before it, so every name, date and line stays readable. Each card is one
// link. On smaller screens the hand becomes a row you swipe (with a mouse, rows of
// cards), in the same order.
export default function ProjectHand() {
  const middle = (hand.length - 1) / 2;
  return (
    <ul className="hand" aria-label="Selected work">
      {hand.map(({ art, name, years, line, fact, to, href, table, ink }, i) => {
        const face = (
          <>
            <b className="hand-name">{name}</b>
            <span className="hand-years">{years}</span>
            <svg viewBox="0 0 240 220" aria-hidden="true">{cardArt[art]}</svg>
            <span className="hand-line">{line}</span>
            <span className="hand-fact">{FACTS[art] || fact}</span>
          </>
        );
        const look = { className: 'hand-card', style: { background: table, color: ink } };
        return (
          <li key={art} style={{ '--turn': i - middle }}>
            {to ? <Link to={to} {...look}>{face}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" {...look}>{face}<span className="sr-only"> (opens in a new tab)</span></a>}
          </li>
        );
      })}
    </ul>
  );
}
