import React, { useEffect, useRef, useState } from 'react';
import { RUN_DATE, agents, approvals, between, callouts, changes, checked, clock, minutes, wrote } from '../../data/agentRun';
import '../../styles/agent-run.css';

// Where everything goes. Time runs left to right at the same scale all day, except for
// the quiet afternoon between `noon` and `evening`, which is cut short and dotted.
const [START, MERGE] = approvals.map(({ at }) => minutes(at));
const layout = ({ start, merge, scale, ...rest }) => ({ ...rest, start, merge, scale, x: (time) => (minutes(time) < MERGE - 60 ? start + (minutes(time) - START) * scale : merge + (minutes(time) - MERGE) * scale) });
const WIDE = layout({
  name: 'wide', width: 1296, height: 206, start: 212, merge: 1104, scale: 2.8,
  bar: 24, dot: 9, gate: 16, rows: [[56], [92], [128, 158]], axis: 200, label: { Build: 48, Review: 52, Fix: 25, Check: 52, Confirm: 66 },
});
const SMALL = layout({
  name: 'small', width: 350, height: 186, start: 7, merge: 276, scale: 0.92,
  bar: 14, dot: 6.5, gate: 11, rows: [[56], [98], [140, 158]], axis: 183,
});
const HOURS = ['09:00', '10:00', '11:00', '12:00', '19:00', '20:00'];
const CUT = '12:35';

const summary = `Timeline of ${RUN_DATE}. Charlton approves the plan at ${clock(approvals[0].at)}. ${agents.length} agents work on ${changes.length} changes to this site: ${wrote} of them change files and ${checked} only check. Charlton approves the merge at ${clock(approvals[1].at)}, and agents then check the live site.`;

function Chart({ layout: { name, width, height, bar, dot, gate, rows, axis, label, start, merge, x } }) {
  const [read, setRead] = useState(null);
  const chart = useRef(null);
  const wide = name === 'wide';
  const lines = rows.flat();
  const cut = x(CUT);
  const marks = changes.flatMap((change, lane) => change.agents.map((agent) => ({ ...agent, change: change.name, left: x(agent.from), right: x(agent.to) - 2, y: rows[lane][agent.row || 0] })));

  const point = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [px, py] = [((event.clientX - box.left) / box.width) * width, ((event.clientY - box.top) / box.height) * height];
    // The nearest bar within reach, so a short one isn't lost beside a long one.
    const [nearest] = marks
      .map((mark) => ({ mark, far: Math.max(mark.left - px, px - mark.right, 0) + Math.max(Math.abs(py - mark.y) - bar / 2, 0) }))
      .filter(({ far }) => far <= (wide ? 4 : 8))
      .sort((a, b) => a.far - b.far);
    setRead(nearest ? nearest.mark : null);
  };
  // A mouse reads as it moves. A tap keeps its note until the next tap, or Escape.
  const mouse = (action) => (event) => { if (event.pointerType !== 'touch') action(event); };
  useEffect(() => {
    if (!read) return undefined;
    const close = ({ key, target }) => { if (key ? key === 'Escape' : !chart.current.contains(target)) setRead(null); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [read]);
  const middle = read ? (read.left + read.right) / 2 : 0;

  return (
    <div ref={chart} className={`run-chart run-${name}`}>
      <svg role="img" aria-label={summary} viewBox={`0 0 ${width} ${height}`} onPointerMove={mouse(point)} onPointerLeave={mouse(() => setRead(null))} onClick={point}>
        <rect className="run-catch" width={width} height={height} />
        {/* The work goes out from the first dot and comes back up to the second. */}
        <g className="run-lines">
          <path d={`M${start} ${gate}V${rows[rows.length - 1][0] - 8}q0 8 8 8`} />
          <path d={`M${merge} ${gate}V${lines[lines.length - 1] - 8}q0 8 8 8`} />
          {rows.map(([first, second]) => (
            <React.Fragment key={first}>
              <path d={`M${start + (first === rows[rows.length - 1][0] ? 8 : 0)} ${first}H${cut}`} />
              {second && <path d={`M${x('11:08')} ${first}q8 0 8 8V${second - 8}q0 8 8 8H${cut}`} />}
              {[first, second].filter(Boolean).map((y) => <React.Fragment key={y}>
                <path className="run-quiet" d={`M${cut} ${y}H${merge}`} />
                <path d={`M${merge + (y === second ? 8 : 0)} ${y}H${x('19:17')}`} />
              </React.Fragment>)}
            </React.Fragment>
          ))}
        </g>
        {changes.map((change, lane) => <text key={change.pull} className="run-name" x={wide ? 0 : start + 10} y={rows[lane][0] + (wide ? 5.5 : -13)}>{change.name}</text>)}
        {marks.map(({ did, step, left, right, y }) => (
          <g key={`${left}-${y}`} className={`run-agent is-${did}`} style={{ '--at': (left - start) / (width - start) }}>
            <rect x={left} y={y - bar / 2} width={right - left} height={bar} rx={wide ? 4 : 3} />
            {label && right - left >= label[step] && <text x={(left + right) / 2} y={y + 5} textAnchor="middle">{step}</text>}
          </g>
        ))}
        {wide && callouts.map(({ change, row, after, text, tick }) => {
          const [left, y] = [x(after), rows[change][row]];
          return <g key={text} className="run-callout">{tick && <rect className="run-tick" x={left - 2} y={y - bar / 2} width="4" height={bar} rx="2" />}<text x={left + 10} y={y + 5}>{text}</text></g>;
        })}
        {HOURS.map((time) => <text key={time} className="run-hour" x={x(time)} y={axis} textAnchor="middle">{time === '12:00' ? 'Noon' : `${clock(time).replace(':00', '')}`}</text>)}
        {approvals.map(({ at, text }, i) => {
          const cx = i ? merge : start;
          const before = i && !wide;
          return <g key={at} className="run-me"><circle cx={cx} cy={gate} r={dot} /><text x={cx + (before ? -1 : 1) * (dot + 7)} y={gate + 5} textAnchor={before ? 'end' : 'start'}>{text}</text></g>;
        })}
        {read && <rect className="run-ring" x={read.left - 3} y={read.y - bar / 2 - 3} width={read.right - read.left + 6} height={bar + 6} rx={wide ? 6 : 5} />}
      </svg>
      {read && (
        <p className={`run-read${middle < width * 0.3 ? ' is-start' : middle > width * 0.7 ? ' is-end' : ''}`} style={{ '--x': `${(middle / width) * 100}%`, top: `${((read.y + bar / 2) / height) * 100}%` }} aria-hidden="true">
          <b>{read.step}, {between(read)}</b>{read.note}
        </p>
      )}
    </div>
  );
}

// A real day of agents working on this site. The heading is also the key to the chart:
// the same bars and dot, with what each of them does.
export default function AgentRun({ children }) {
  return (
    <div className="run">
      <h2 className="run-key">
        <span><i className="is-write" />Agents write most of my code.</span>{' '}
        <span><i className="is-check" />Other agents check it.</span>{' '}
        <span><i className="is-me" />I decide what goes live.</span>
      </h2>
      <Chart layout={WIDE} />
      <Chart layout={SMALL} />
      {children}
    </div>
  );
}
