// One day of agents working on this site: the chart at the top of the home page, and
// the list on /agents. Times are Pacific, to the minute, from the log Claude Code kept
// of the run. What the agents changed and found is public:
//   github.com/azoni-ai/azoni-website/pull/23, /24 and /25; the link rule's fix is
//   commit 35186d7, and the empty printed chart became pull/26.
// `did` is 'write' for an agent that changed files and 'check' for one that only
// checked. A lead agent isn't in the list: it planned the work with me, wrote the
// scripts that ran these 21, and made the 12:35 fix.
const repo = 'https://github.com/azoni-ai/azoni-website';

export const RUN_DATE = 'December 16, 2026';
export const approvals = [
  { at: '08:24', text: 'I approve the plan' },
  { at: '19:00', text: 'I approve the merge' },
];

// `row` puts an agent on the change's second line, where two worked side by side.
export const changes = [
  {
    name: 'Old addresses', pull: 23, href: `${repo}/pull/23`,
    agents: [
      { from: '08:33', to: '09:03', did: 'write', step: 'Build', note: 'Sent the site’s old addresses to the right pages and dated the sitemap from git.' },
      { from: '09:03', to: '09:23', did: 'check', step: 'Review', note: 'Found a test that passed even when the code was broken, and two things nothing tested.' },
      { from: '09:23', to: '09:39', did: 'write', step: 'Fix', note: 'Fixed all six points, then broke the code on purpose to see the tests fail.' },
      { from: '11:18', to: '11:40', did: 'check', step: 'Check', note: 'Tried the preview site. No problems.' },
      { from: '19:17', to: '19:41', did: 'check', step: 'Check', note: 'Tried the live site after release. No problems.' },
    ],
  },
  {
    name: 'Home page cards', pull: 24, href: `${repo}/pull/24`,
    agents: [
      { from: '08:33', to: '09:56', did: 'write', step: 'Build', note: 'Put the cards in rows on laptop-size windows, where some had been out of sight.' },
      { from: '09:56', to: '10:22', did: 'check', step: 'Review', note: 'Passed it, with three small notes.' },
      { from: '11:18', to: '11:48', did: 'check', step: 'Check', note: 'Tried the preview at five window sizes and caught a wrong number in the write-up.' },
      { from: '11:48', to: '11:58', did: 'check', step: 'Confirm', note: 'Tried to prove those notes wrong. They held.' },
      { from: '19:17', to: '19:52', did: 'check', step: 'Check', note: 'Tried the live home page and found an older bug: the GitHub chart printed empty.' },
      { from: '19:52', to: '20:05', did: 'check', step: 'Confirm', note: 'Confirmed the bug was there before this release. The fix went live the next morning.' },
    ],
  },
  {
    name: 'Looks and accessibility', pull: 25, href: `${repo}/pull/25`,
    agents: [
      { from: '08:33', to: '09:04', did: 'write', step: 'Build', note: 'Fixed faint text, long lines and the error screen.' },
      { from: '09:04', to: '10:11', did: 'write', step: 'Build', note: 'Added print styles and new icons.' },
      { from: '10:11', to: '10:49', did: 'check', step: 'Review', note: 'Found a test that couldn’t fail, and new files that would have been left out.' },
      { from: '10:49', to: '10:59', did: 'write', step: 'Fix', note: 'Fixed both, then broke the new link filter three ways to see the tests fail.' },
      { from: '11:18', to: '11:44', did: 'check', step: 'Check', note: 'Fed the preview made-up data and found a way past the new link filter.' },
      { from: '11:44', to: '11:51', did: 'check', step: 'Confirm', note: 'Tried to prove that finding wrong and couldn’t. It was fixed at 12:35, hours before release.' },
      { from: '11:18', to: '12:15', did: 'check', step: 'Check', row: 1, note: 'Tried printing, icons and dark mode on the preview, and caught two mistakes in the write-up.' },
      { from: '12:15', to: '12:27', did: 'check', step: 'Confirm', row: 1, note: 'Printed the pages again and agreed on both.' },
      { from: '19:17', to: '19:48', did: 'check', step: 'Check', note: 'Tried the live pages. No problems.' },
      { from: '19:17', to: '19:40', did: 'check', step: 'Check', row: 1, note: 'Tried printing from the live site. No problems.' },
    ],
  },
];

// Written on the chart itself, at the end of the morning.
export const callouts = [
  { change: 2, row: 0, after: '11:51', text: 'Found a way past the new link filter' },
  { change: 2, row: 1, after: '12:35', text: 'Fixed at 12:35 PM', tick: true },
];

export const agents = changes.flatMap((change) => change.agents.map((agent) => ({ ...agent, change: change.name })));
export const wrote = agents.filter(({ did }) => did === 'write').length;
export const checked = agents.length - wrote;

export const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
// '19:17' as '7:17 PM'; with `short`, as '7:17'.
export const clock = (time, short) => {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:${time.slice(3)}${short ? '' : hour < 12 ? ' AM' : ' PM'}`;
};
// '9:03 to 9:23 AM', or '11:48 AM to 12:15 PM' across noon.
export const between = ({ from, to }) => `${clock(from, (from < '12:00') === (to < '12:00'))} to ${clock(to)}`;
