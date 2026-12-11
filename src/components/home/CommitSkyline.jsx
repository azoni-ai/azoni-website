import React, { useEffect, useRef, useState } from 'react';
import { firstCommits } from '../../data/timeline';

const DAY = 86400000;
const dateAt = (from, index) => new Date(Date.parse(`${from}T00:00:00Z`) + index * DAY);
const format = (date, options) => date.toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
const plural = (n) => `${n.toLocaleString('en-US')} contribution${n === 1 ? '' : 's'}`;

// The share of the chart's height a day with this many contributions takes up.
// Every day keeps a sliver, so the edge stays visible through quiet weeks.
const TOP = 0.86;
const heightOf = (count, most) => (most ? Math.max(0.006, (count / most) * TOP) : 0.006);

// One step per day, closed along the bottom.
export function skylinePath(counts) {
  const most = Math.max(...counts);
  const steps = counts.map((count, i) => `V${(100 - heightOf(count, most) * 100).toFixed(2)}H${i + 1}`);
  return `M0 100${steps.join('')}V100Z`;
}

// Puts each label above the days it covers, and above any label it would touch.
export function placeLabels({ from, counts }, width, height, labels = firstCommits) {
  const most = Math.max(...counts);
  const dayWidth = width / counts.length;
  const placed = [];
  labels.forEach(({ date, label, side }) => {
    const index = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
    if (index < 0 || index >= counts.length) return;
    const x = (index + 0.5) * dayWidth;
    const size = label.length * 8 + 14;
    const left = side === 'left' && x > size + 20;
    const [start, end] = left ? [x - size, x] : [x, x + size];
    if (end > width) return;
    const covered = counts.slice(Math.max(0, Math.floor(start / dayWidth)), Math.ceil(end / dayWidth) + 1);
    let bottom = heightOf(Math.max(...covered), most) * height + 14;
    placed.forEach((other) => {
      if (start < other.end + 8 && end > other.start - 8 && Math.abs(bottom - other.bottom) < 26) bottom = other.bottom + 26;
    });
    const stem = bottom - heightOf(counts[index], most) * height;
    placed.push({ label, left, x, start, end, bottom, stem });
  });
  return placed;
}

// The bottom edge of the home page's opening block: a year of GitHub activity,
// cut out of the colour. Point at it, or drag along it, to read a day.
export default function CommitSkyline({ daily }) {
  const box = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [day, setDay] = useState(null);

  useEffect(() => {
    const measure = () => setSize({ width: box.current?.clientWidth || 0, height: box.current?.clientHeight || 0 });
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [daily]);

  // Holds the chart's place until GitHub answers; without an answer it stays plain.
  if (!daily) return <div className="skyline is-empty" ref={box} />;
  const { from, counts } = daily;
  const most = Math.max(...counts);
  const busiest = counts.indexOf(most);
  const full = { month: 'long', day: 'numeric', year: 'numeric' };
  const summary = `GitHub contributions per day, ${format(dateAt(from, 0), full)} to ${format(dateAt(from, counts.length - 1), full)}. The busiest day was ${format(dateAt(from, busiest), full)}, with ${plural(most)}.`;
  const labels = size.width >= 900 ? placeLabels(daily, size.width, size.height) : [];
  const read = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setDay(Math.min(counts.length - 1, Math.max(0, Math.floor(((event.clientX - left) / width) * counts.length))));
  };
  const months = counts.map((_, i) => dateAt(from, i)).map((date, i) => ({ date, i })).filter(({ date, i }) => date.getUTCDate() === 1 && i < counts.length - 12);

  return (
    <>
      <div className={`skyline${day == null ? '' : ' is-reading'}`} ref={box} onPointerMove={read} onPointerDown={read} onPointerLeave={() => setDay(null)}>
        <svg role="img" aria-label={summary} viewBox={`0 0 ${counts.length} 100`} preserveAspectRatio="none"><path d={skylinePath(counts)} /></svg>
        {labels.map((l) => (
          <span key={l.label} className={`skyline-label${l.left ? ' is-left' : ''}`} style={{ left: l.x, bottom: l.bottom }} aria-hidden="true">
            {l.label}<i style={{ height: l.stem }} />
          </span>
        ))}
        {day != null && (
          <span className={`skyline-day${day > counts.length / 2 ? ' is-left' : ''}`} style={{ left: `${((day + 0.5) / counts.length) * 100}%` }} aria-hidden="true">
            <b>{plural(counts[day])}</b>{format(dateAt(from, day), { weekday: 'long', month: 'long', day: 'numeric' })}
          </span>
        )}
      </div>
      <ol className="skyline-months" aria-hidden="true">
        {months.map(({ date, i }) => <li key={i} style={{ left: `${(i / counts.length) * 100}%` }}>{format(date, { month: 'short' })}</li>)}
      </ol>
    </>
  );
}
