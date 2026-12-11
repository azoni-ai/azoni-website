import React from 'react';

// The picture on each project card. Flat shapes in a 240 x 220 box, drawn here
// so they stay sharp at any size and load with the page.
const Rect = (props) => <rect {...props} />;
const Dot = ({ x, y, r, ...props }) => <circle cx={x} cy={y} r={r} {...props} />;
const ground = (fill) => <rect width="240" height="220" fill={fill} />;

// FaB Stats: the matchup grid. Nobody plays against their own hero, hence the gaps.
const SHADES = ['#3a2f12', '#6f5614', '#a98112', '#e0ad12', '#ffd84a'];
const MATCHUPS = [[0, 3, 4, 1, 2, 4], [2, 0, 1, 3, 4, 2], [3, 4, 0, 2, 1, 3], [4, 2, 3, 0, 3, 1], [1, 3, 2, 4, 0, 4], [3, 1, 4, 2, 3, 0]];
const fabStats = (
  <>
    {ground('#191712')}
    {MATCHUPS.map((row, r) => row.map((shade, c) => (r === c
      ? <Rect key={`${r}${c}`} x={23 + c * 34} y={13 + r * 34} width="25" height="25" rx="3" fill="none" stroke="#3a2f12" strokeWidth="2" />
      : <Rect key={`${r}${c}`} x={21 + c * 34} y={11 + r * 34} width="29" height="29" rx="4" fill={SHADES[shade]} />)))}
  </>
);

// Old Ways Today: its stone well.
const STONES = ['#8c8170', '#a3977f', '#776d5e'];
const oldWays = (
  <>
    {ground('#ecdcb6')}
    <Dot x="192" y="46" r="24" fill="#f8efd6" />
    <path d="M0 182h240v38H0z" fill="#b9a36a" />
    <Rect x="64" y="70" width="10" height="80" fill="#5b3a22" /><Rect x="158" y="70" width="10" height="80" fill="#5b3a22" />
    <path d="M38 76 116 26l78 50z" fill="#b4562f" /><path d="M38 76 116 26v50z" fill="#8f4023" />
    <Rect x="56" y="90" width="120" height="8" rx="4" fill="#5b3a22" />
    <Rect x="114" y="98" width="4" height="22" fill="#3d2716" /><path d="M101 118h30l-4 26h-22z" fill="#6f8a5c" />
    {[0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((i) => {
      const left = 52 + i * 26 - (row % 2 ? 13 : 0);
      const x = Math.max(52, left);
      const right = Math.min(180, left + 24 + (row % 2 && i === 4 ? 13 : 0));
      return <Rect key={`${row}${i}`} x={x} y={142 + row * 20} width={right - x} height="18" rx="3" fill={STONES[(i + row) % 3]} />;
    }))}
  </>
);

// BumbleJax: a print on a wall.
const bumbleJax = (
  <>
    {ground('#f3d7dc')}
    <Rect x="54" y="26" width="144" height="156" rx="2" fill="#5d1023" /><Rect x="46" y="18" width="144" height="156" rx="2" fill="#fff" />
    <Rect x="58" y="30" width="120" height="132" fill="#10224a" /><Dot x="142" y="72" r="22" fill="#ffb02e" />
    <path d="M58 124 92 88l30 34 18-18 38 40v18H58z" fill="#c4214a" /><path d="m58 146 40-20 34 22 46-18v32H58z" fill="#ff7a59" />
    <Rect y="198" width="240" height="22" fill="#e3b7bf" />
  </>
);

// Row Crew: one lap of the planet, with the boat partway round.
const lap = { fill: 'none', stroke: '#ffcf5c', strokeWidth: 5, strokeDasharray: '1 11', strokeLinecap: 'round' };
const rowCrew = (
  <>
    {ground('#0b2340')}
    <g transform="rotate(-14 120 108)"><path d="M18 108a102 36 0 0 1 204 0" {...lap} /></g>
    <Dot x="120" y="108" r="66" fill="#1c5c86" />
    <path d="M82 66c20-16 46-12 52 2s-18 18-14 34-28 22-42 4-10-30 4-40zM142 112c16-8 36 0 38 12s-16 34-30 30-22-34-8-42zM92 140c8-4 18 0 18 10s-10 14-16 8-8-15-2-18z" fill="#4fb08a" />
    <g transform="rotate(-14 120 108)"><path d="M18 108a102 36 0 0 0 204 0" {...lap} /></g>
    <g transform="translate(190 122) rotate(-34) scale(.88)">
      <path d="M-36 0h72c-9 13-18 16-36 16s-27-3-36-16z" fill="#fff" /><Rect x="-3" y="-21" width="6" height="22" rx="3" fill="#fff" /><Dot x="0" y="-27" r="8" fill="#ff6a4a" />
      <path d="M-3-10-26 22" stroke="#ffcf5c" strokeWidth="5" strokeLinecap="round" />
    </g>
  </>
);

// Bench Only: a loaded bar.
const benchOnly = (
  <>
    {ground('#d8f24e')}
    <Rect y="105" width="240" height="10" fill="#22281a" />
    {[[20, 156, 18, '#22281a'], [41, 126, 15, '#ff5a36'], [59, 94, 12, '#22281a'], [202, 156, 18, '#22281a'], [184, 126, 15, '#ff5a36'], [169, 94, 12, '#22281a']].map(([x, h, w, fill]) => <Rect key={x} x={x} y={110 - h / 2} width={w} height={h} rx="5" fill={fill} />)}
    {[90, 98, 106, 130, 138, 146].map((x) => <Rect key={x} x={x} y="102" width="4" height="16" rx="2" fill="#6f7c2b" />)}
  </>
);

// Agent tool server: every agent goes through the one box.
const AGENTS = Array.from({ length: 8 }, (_, i) => [120 + Math.cos(i * Math.PI / 4 + 0.39) * 82, 110 + Math.sin(i * Math.PI / 4 + 0.39) * 82].map((n) => Math.round(n * 10) / 10));
const toolServer = (
  <>
    {ground('#4b3bd1')}
    {AGENTS.map(([x, y]) => <line key={`l${x}${y}`} x1="120" y1="110" x2={x} y2={y} stroke="#b6acff" strokeWidth="5" />)}
    {AGENTS.map(([x, y], i) => (i % 2 ? <Dot key={x + y} x={x} y={y} r="15" fill="#fff" /> : <Rect key={x + y} x={x - 14} y={y - 14} width="28" height="28" rx="7" fill="#ff8a5c" />))}
    <Rect x="86" y="76" width="68" height="68" rx="15" fill="#17114f" />
    <Rect x="101" y="93" width="38" height="7" rx="3.5" fill="#b6acff" /><Rect x="101" y="107" width="38" height="7" rx="3.5" fill="#b6acff" /><Rect x="101" y="121" width="22" height="7" rx="3.5" fill="#ff8a5c" />
  </>
);

// Claude usage meter: the three limits as dials, and the days until the reset.
const arc = (r, share) => {
  const end = Math.PI * (1 + share);
  return `M${120 - r} 146A${r} ${r} 0 0 1 ${(120 + r * Math.cos(end)).toFixed(1)} ${(146 + r * Math.sin(end)).toFixed(1)}`;
};
const usageMeter = (
  <>
    {ground('#ffe7dc')}
    {[[92, 0.72, '#e0492a'], [66, 0.46, '#7a2415'], [40, 0.86, '#ff9c6e']].map(([r, share, stroke]) => (
      <g key={r} fill="none" strokeWidth="18" strokeLinecap="round"><path d={arc(r, 0.9999)} stroke="#f7c9b8" /><path d={arc(r, share)} stroke={stroke} /></g>
    ))}
    <Rect y="172" width="240" height="48" fill="#5f1a0e" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <Rect key={i} x={20 + i * 29.2} y="184" width="24" height="24" rx="4" fill={i < 5 ? '#ff9c6e' : '#8d3a27'} />)}
  </>
);

export const cardArt = {
  'fab-stats': fabStats, 'old-ways-today': oldWays, bumblejax: bumbleJax, 'row-crew': rowCrew,
  'bench-only': benchOnly, 'tool-server': toolServer, 'usage-meter': usageMeter,
};
