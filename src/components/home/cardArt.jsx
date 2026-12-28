import React from 'react';

// The picture for each project. Flat shapes in a 240 x 220 box, drawn here so
// they stay sharp at any size and load with the page. In the hand the next card
// covers the right third, so the first four keep their subject left of x = 160.
// The background runs past the box, for places that show it wider (the Work page).
const Rect = (props) => <rect {...props} />;
const Dot = ({ x, y, r, ...props }) => <circle cx={x} cy={y} r={r} {...props} />;
const ground = (fill) => <rect x="-240" y="-4" width="720" height="228" fill={fill} />;

// T-Mobile: a tower on the network its operations teams look after.
const RINGS = [[34, '#ff9ccb'], [60, '#f0509c'], [86, '#d6006e'], [112, '#97004c'], [138, '#640335'], [164, '#4a0427']];
const tMobile = (
  <>
    {ground('#36041d')}
    {[...RINGS].reverse().map(([r, stroke]) => <circle key={r} cx="82" cy="62" r={r} fill="none" stroke={stroke} strokeWidth="13" />)}
    <path d="M82 66 45 226h74z" fill="#36041d" />
    <g stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M82 62 44 230M82 62l38 168" />
      <path d="M72 108h20L61 152h42L50 202h64" strokeWidth="5" />
    </g>
    <Dot x="82" y="60" r="12" fill="#fff" />
  </>
);

// Capital One: every customer email gets checked, and a failure raises an alert.
const MAIL = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
const capitalOne = (
  <>
    {ground('#cfe4f3')}
    {MAIL.map(([c, r]) => {
      const failed = c === 1 && r === 1;
      return (
        <g key={`${c}${r}`} transform={`translate(${14 + c * 78} ${16 + r * 66})`}>
          <Rect width="62" height="44" rx="5" fill={failed ? '#d8342b' : '#fff'} />
          <path d="m3 5 28 20L59 5" fill="none" stroke={failed ? '#fff' : '#0b4a7d'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <Dot x="58" y="42" r="13" fill={failed ? '#fff' : '#1f9d63'} stroke="#cfe4f3" strokeWidth="4" />
          {failed ? <path d="M58 35v8M58 48.5v.1" stroke="#d8342b" strokeWidth="5" strokeLinecap="round" />
            : <path d="m52.5 42.5 4 4 7.5-8.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      );
    })}
  </>
);

// Dustbunny: the fifty machines on their shelves, ten to a shelf, and the bunny.
const SCREENS = ['#8fe356', '#8fe356', '#f3efff', '#8fe356', '#6cc53a', '#8fe356', '#8fe356', '#6cc53a', '#8fe356', '#f3efff'];
const dustbunny = (
  <>
    {ground('#1c1238')}
    {[0, 1, 2, 3, 4].map((shelf) => (
      <g key={shelf} transform={`translate(0 ${9 + shelf * 33})`}>
        <Rect x="-240" y="21" width="720" height="4" fill="#4a3a86" />
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`translate(${11 + i * 22} 0)`}>
            <Rect x="1.5" y="2" width="16" height="13" rx="2" fill={SCREENS[(i * 3 + shelf * 7) % 10]} /><Rect y="16.5" width="19" height="3.5" rx="1.75" fill="#bba6ff" />
          </g>
        ))}
      </g>
    ))}
    <Rect x="-240" y="180" width="720" height="40" fill="#34256b" />
    <g transform="translate(30 150)" fill="#dccfff">
      <ellipse cx="50" cy="6" rx="5" ry="15" transform="rotate(-14 50 6)" fill="#bba6ff" /><ellipse cx="61" cy="5" rx="5" ry="15" transform="rotate(6 61 5)" />
      <ellipse cx="30" cy="40" rx="25" ry="18" /><Dot x="57" y="27" r="13" /><Dot x="5" y="36" r="7.5" fill="#fff" />
      <ellipse cx="27" cy="56" rx="15" ry="4.5" /><ellipse cx="53" cy="56" rx="11" ry="4" />
      <Dot x="61" y="25" r="2.2" fill="#1c1238" />
    </g>
  </>
);

// OLI Fitness: the 25 joints a Kinect tracks, at the bottom of a squat.
const J = {
  head: [86, 42], neck: [86, 62], shoulders: [86, 70], middle: [86, 100], base: [86, 130],
  sl: [64, 74], el: [44, 96], wl: [43, 76], hl: [42, 67], tl: [41, 59], bl: [48, 62], sr: [108, 74], er: [128, 96], wr: [129, 76], hr: [130, 67], tr: [131, 59], br: [124, 62],
  pl: [72, 134], kl: [38, 144], al: [52, 190], fl: [38, 200], pr: [100, 134], kr: [134, 144], ar: [120, 190], fr: [134, 200],
};
const BONES = ['head neck shoulders middle base', 'shoulders sl el wl hl tl', 'hl bl', 'shoulders sr er wr hr tr', 'hr br', 'base pl kl al fl', 'base pr kr ar fr'];
const oliFitness = (
  <>
    {ground('#d3f3ef')}
    <Rect x="-240" y="206" width="720" height="14" fill="#8fd3cc" />
    <Rect x="2" y="64" width="168" height="7" rx="3.5" fill="#0a3438" />
    {[[10, 62], [22, 46], [140, 46], [152, 62]].map(([x, h], i) => <Rect key={x} x={x} y={67.5 - h / 2} width="10" height={h} rx="3" fill={i % 3 ? '#0a3438' : '#ff5c3d'} />)}
    {BONES.map((bone) => <polyline key={bone} points={bone.split(' ').map((joint) => J[joint].join(',')).join(' ')} fill="none" stroke="#0c7680" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />)}
    {Object.entries(J).map(([joint, [x, y]]) => <Dot key={joint} x={x} y={y} r={joint === 'head' ? 13 : 4.5} fill={joint === 'head' ? '#0c7680' : '#fff'} stroke="#0a3438" strokeWidth={joint === 'head' ? 0 : 2.5} />)}
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(178 ${92 + i * 34})`}><Rect width="50" height="10" rx="5" fill="#a5ddd6" /><Rect width={[44, 36, 48][i]} height="10" rx="5" fill="#0c7680" /></g>)}
  </>
);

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

// Creator Prints: a wall of prints by different artists, each with its price tile.
// The BumbleJax card covers the right third in the hand, so the wall's prints stay
// left of x = 160.
const creatorPrints = (
  <>
    {ground('#ebe4d6')}
    <Rect x="24" y="28" width="92" height="64" fill="#cbbfa8" /><Rect x="20" y="24" width="92" height="64" fill="#a9c9e0" />
    <Rect x="30" y="34" width="26" height="9" rx="4.5" fill="#fff" /><Rect x="70" y="42" width="20" height="7" rx="3.5" fill="#fff" />
    <path d="M20 76 46 50l16 14 18-22 32 30v16H20z" fill="#5f7f93" /><path d="M20 82 52 64l20 12 18-8 22 12v8H20z" fill="#3e5b6c" />
    <Rect x="124" y="28" width="36" height="72" fill="#cbbfa8" /><Rect x="120" y="24" width="36" height="72" fill="#e85d3f" />
    <Rect x="152" y="24" width="4" height="72" fill="#b9432b" /><Dot x="137" y="46" r="9" fill="#ffd25a" />
    <path d="M120 96V78l10-12 9 10 13-16v36z" fill="#2c2924" />
    <Rect x="20" y="104" width="60" height="76" fill="#2c2924" /><Rect x="25" y="109" width="50" height="66" fill="#fbf8f2" />
    <Rect x="33" y="118" width="34" height="48" fill="#2f6f6a" /><Rect x="33" y="140" width="34" height="26" fill="#d9a441" /><Dot x="56" y="130" r="6" fill="#fbf8f2" />
    <Rect x="94" y="114" width="62" height="46" fill="#cbbfa8" /><Rect x="90" y="110" width="62" height="46" fill="#1f2f4a" />
    <Dot x="128" y="126" r="8" fill="#f1e6c8" /><Rect x="100" y="142" width="42" height="3" rx="1.5" fill="#f1e6c8" /><Rect x="108" y="148" width="26" height="3" rx="1.5" fill="#8fa0bd" />
    {[[20, 186], [90, 164], [120, 99]].map(([x, y]) => <Rect key={x} x={x} y={y} width="28" height="9" rx="2" fill="#fff" />)}
    <Rect x="176" y="44" width="58" height="86" fill="#cbbfa8" /><Rect x="172" y="40" width="58" height="86" fill="#9b8ec7" />
    <Rect y="202" width="240" height="18" fill="#cbbfa8" />
  </>
);

// Row Crew: the crew's boat on one lap of the planet. The line is what they have
// rowed and the dots are the rest. In the hand the boat stays clear of the next card.
const lap = { fill: 'none', stroke: '#ffcf5c', strokeWidth: 5, strokeLinecap: 'round' };
const ahead = { ...lap, strokeDasharray: '.1 12' };
const SEATS = [-21, 1, 23];
const rowCrew = (
  <>
    {ground('#0a2433')}
    <path d="M-6.6 128.1A116 38-14 0 1 218.6 71.9" {...ahead} opacity=".5" />
    <Dot x="106" y="100" r="80" fill="#1f7096" />
    <path d="M48 56c14-20 40-32 64-30 10 8 2 20-10 22-8 8-2 18-12 26-6 12-18 14-22 4-10-4-22-10-20-22zM92 96c12-6 28 0 34 12 4 14-8 22-14 36-6 12-14 10-14-2-2-14-16-28-6-46zM140 42c14 6 30 20 36 36-8 8-18 2-24-6-10-4-20-18-12-30zM146 94c12-6 30 0 36 10-2 18-10 34-22 42-10-6-6-20-12-28-8-6-10-18-2-24z" fill="#5cc4a4" />
    <path d="M80 143.7A116 38-14 0 0 218.6 71.9" {...ahead} />
    <path d="M-6.6 128.1A116 38-14 0 0 80 143.7" {...lap} />
    <g transform="translate(80 138.7) rotate(-7) scale(1.16)">
      {SEATS.map((x) => <path key={x} d={`M${x - 5}-1c0-12 2-17 7-17s7 5 7 17z`} fill="#ff6a4a" />)}
      {SEATS.map((x) => <Dot key={x} x={x + 2} y="-23" r="6" fill="#ffe1cf" />)}
      <path d="M-54-4c24 4 84 4 108 0-10 13-30 16-54 16s-44-3-54-16z" fill="#fff" />
      <g {...lap}>
        {SEATS.map((x) => <path key={x} d={`M${x + 6}-9l-21 28`} strokeWidth="3.2" />)}
        {SEATS.map((x) => <path key={x} d={`M${x - 11.5} 14.5l-6 8`} strokeWidth="7" />)}
      </g>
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
  't-mobile': tMobile, 'capital-one': capitalOne, dustbunny, 'oli-fitness': oliFitness,
  'fab-stats': fabStats, 'old-ways-today': oldWays, 'creator-prints': creatorPrints, bumblejax: bumbleJax, 'row-crew': rowCrew,
  'bench-only': benchOnly, 'tool-server': toolServer, 'usage-meter': usageMeter,
};
