import React, { useEffect, useRef, useState } from 'react';
import { firstCommits } from '../../data/timeline';

const DAY = 86400000;
const format = (date, options) => date.toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
const plural = (n) => `${n.toLocaleString('en-US')} contribution${n === 1 ? '' : 's'}`;
const LONG = { month: 'long', day: 'numeric', year: 'numeric' };

// The last twelve calendar months, oldest first, ending with the current one.
export function monthRows({ from, counts }) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const rows = new Map();
  counts.forEach((count, i) => {
    const date = new Date(start + i * DAY);
    const iso = date.toISOString().slice(0, 10);
    const key = iso.slice(0, 7);
    if (!rows.has(key)) rows.set(key, { key, name: format(date, { month: 'long' }), total: 0, days: [] });
    const row = rows.get(key);
    row.total += count;
    row.days.push({ iso, date, day: date.getUTCDate(), count });
  });
  return [...rows.values()].slice(-12);
}

// Where everything goes. Wide: a month per row. Tall, for phones: a month per column.
const WIDE = {
  name: 'wide', width: 1296, height: 697, radius: (n) => (n ? 2.6 + Math.sqrt(n) * 2.55 : 1.6), card: [22, 32],
  at: (month, day) => [116 + (day - 1) * 36.2, 46 + month * 55],
  find: (x, y) => [Math.round((y - 46) / 55), Math.round((x - 116) / 36.2) + 1],
};
const TALL = {
  name: 'tall', width: 350, height: 506, radius: (n) => (n ? 1.4 + Math.sqrt(n) * 1.25 : 1), card: [13, 18],
  at: (month, day) => [21 + month * 28, 34 + (day - 1) * 15.2],
  find: (x, y) => [Math.round((x - 21) / 28), Math.round((y - 34) / 15.2) + 1],
};

function Chart({ rows, layout, summary }) {
  const [read, setRead] = useState(null);
  const { width, height, radius, card: [w, h], at } = layout;
  const wide = layout === WIDE;
  const latest = rows.length - 1;
  const last = rows[latest].days[rows[latest].days.length - 1];
  const daysLeft = Array.from({ length: 31 - last.day }, (_, i) => last.day + 1 + i).filter((day) => new Date(Date.UTC(last.date.getUTCFullYear(), last.date.getUTCMonth(), day)).getUTCMonth() === last.date.getUTCMonth());
  const marks = firstCommits.flatMap((first) => {
    const month = rows.findIndex(({ key }) => first.date.startsWith(key));
    return month < 0 ? [] : [{ ...first, month, day: Number(first.date.slice(8)) }];
  });

  const point = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [month, day] = layout.find(((event.clientX - box.left) / box.width) * width, ((event.clientY - box.top) / box.height) * height);
    const found = rows[month]?.days.find((entry) => entry.day === day);
    setRead(found ? { ...found, month } : null);
  };
  const [x, y] = read ? at(read.month, read.day) : [0, 0];
  const started = read && marks.find(({ date }) => date === read.iso);

  let order = 0;
  return (
    <div className={`dots dots-${layout.name}`}>
      <svg role="img" aria-label={summary} viewBox={`0 0 ${width} ${height}`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setRead(null)}>
        <rect className="dots-catch" width={width} height={height} />
        {rows.map(({ key, name, total }, month) => {
          const [left, top] = at(month, 1);
          return wide
            ? <g key={key}><text x="0" y={top + 5}>{name}</text><text className="dots-total" x={width} y={top + 5} textAnchor="end">{total.toLocaleString('en-US')}</text></g>
            : <text key={key} x={left} y="12" textAnchor="middle">{name[0]}</text>;
        })}
        {rows.map(({ key, days }, month) => days.map(({ iso, day, count }) => {
          const [cx, cy] = at(month, day);
          order += 1;
          return <circle key={`${key}${iso}`} className={count ? 'dot' : 'dot is-none'} cx={cx} cy={cy} r={radius(count)} style={{ '--i': order }} />;
        }))}
        {daysLeft.map((day) => { const [cx, cy] = at(latest, day); return <circle key={day} className="dot-ahead" cx={cx} cy={cy} r={radius(0)} />; })}
        {marks.map(({ date, name, color, month, day }) => {
          const [cx, cy] = at(month, day);
          const end = day > 24;
          return (
            <g key={date} transform={`translate(${cx} ${cy})`} className="dots-first">
              <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w / 5.5} fill={color} transform="rotate(-9)" />
              {wide && <text x={end ? 12 : -12} y="-24" textAnchor={end ? 'end' : 'start'}>{name}</text>}
            </g>
          );
        })}
        {read && <circle className="dot-ring" cx={x} cy={y} r={Math.max(radius(read.count) + 3, 6)} />}
      </svg>
      {read && (
        <p className={`dots-read${x < width * 0.14 ? ' is-start' : x > width * 0.86 ? ' is-end' : ''}`} style={{ left: `${(x / width) * 100}%`, top: `${((y - radius(read.count)) / height) * 100}%` }} aria-hidden="true">
          <b>{plural(read.count)}</b> {format(read.date, { weekday: 'long', month: 'long', day: 'numeric' })}{started && <><br />First commit of {started.name}</>}
        </p>
      )}
    </div>
  );
}

// One dot per day for the last twelve months, sized by GitHub contributions.
// The dots pop in, in date order, the first time the chart is scrolled to.
export default function YearOfDots({ daily, loading }) {
  const box = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!daily || seen || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setSeen(true); });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [daily, seen]);

  // Keeps the chart's place while GitHub answers. With no answer there is no chart.
  if (!daily) return loading ? <div className="dots-space" /> : null;
  const rows = monthRows(daily);
  const days = rows.flatMap((row) => row.days);
  const busiest = days.reduce((most, day) => (day.count > most.count ? day : most));
  const summary = `GitHub contributions per day, ${format(days[0].date, LONG)} to ${format(days[days.length - 1].date, LONG)}. The busiest day was ${format(busiest.date, LONG)}, with ${plural(busiest.count)}.`;
  return (
    <div ref={box} className={seen ? 'is-seen' : undefined}>
      <Chart rows={rows} layout={WIDE} summary={summary} />
      <Chart rows={rows} layout={TALL} summary={summary} />
      <ul className="dots-key">{firstCommits.filter(({ date }) => date >= days[0].iso).map(({ name, color }) => <li key={name}><i style={{ background: color }} />{name}</li>)}</ul>
    </div>
  );
}
