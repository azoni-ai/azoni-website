# Traffic Leaderboard

> Status (December 2026): /leaderboard redirects to /live and the page is not shown. Kept for reference.

Cross-site visitor leaderboard at **/leaderboard**. Ranks every site I run by
visitors, with 24h / 7d / 30d windows and per-site icons.

## How it works (one log path per site)

```
each site  ──(1 session beacon)──►  azoni.ai/.netlify/functions/log-visit
                                          │  writes ONE tiny row
                                          ▼
                                   Firestore `site_visits`  { source, ts, ttl }
                                          │
   /leaderboard page ◄── leaderboard.js ─┘  count() per site × window (cached 15m)
```

- **One beacon per site.** Each site fires exactly one visit per session to the
  shared `log-visit` endpoint. No double-logging.
- **Dedicated collection.** Visits live in `site_visits`, NOT `agent_activity`,
  so the ops feed and homepage cost reads stay lean.
- **Cheap aggregation.** `leaderboard.js` uses Firestore `count()` aggregations
  (≈1 read per site per window) and caches the whole board in
  `settings/leaderboard` for 15 min. The page fetches ONE endpoint.
- **Launchpad apps too.** The 8 launchpad apps send the same once-per-session
  beacon to `log-visit`, and `leaderboard.js` counts them like every other site.
  Their own `/launchpad/view` beacon to the MCP server is separate (it feeds the
  launchpad console), and the leaderboard doesn't read it.
- **Total views per card.** Every card shows all-time total regardless of the
  selected window. For beacon sites the total uses the auto single-field index,
  so it works even before the composite index below exists.
- **Start date.** The page says each site counts visits starting `START_DATE`
  in `leaderboard.js` (2026-07-06), the day visitor logging went live.

## One-time setup (Firebase console — not in repo)

The `site_visits` index is in `firestore.indexes.json`.

1. **Composite index** for the count query. On first load the function logs a
   `FAILED_PRECONDITION` with a direct "create index" link — click it. Or create
   manually: collection `site_visits`, fields `source` (Asc) + `ts` (Asc).
   Until it exists, beacon sites show `—` (the endpoint still returns 200).
2. **No TTL policy.** Each row carries a `ttl` field 40 days out, but every
   card's all-time total counts each row since the start date. A TTL policy on
   `site_visits.ttl` would delete that history, so leave it off unless the
   history should go.

No new env vars — reuses the existing `FIREBASE_*` values.

## Per-site instrumentation status

| Site | How it reports | Source key | Status |
|---|---|---|---|
| azoni.ai | top-level beacon in `App.jsx` → `/log-visit` | `azoni` | ✅ deployed |
| benchpressonly.com | module beacon in `benchonly/src/main.jsx` | `benchpressonly` | ✅ deployed |
| oldwaystoday.com | `VisitTracker.jsx` in Next layout (CSP allows https:) | `oldwaystoday` | ✅ deployed |
| fabstats.net | existing `PageVisitTracker` redirected → same-origin proxy `log-visit.mts` (strict CSP) | `fabstats` | ✅ deployed |
| embedroute.com | `VisitTracker.tsx` → Next route forwards once | `embedroute` | ✅ deployed |
| rowcrew | beacon in `prediction/Webapp/rowing-tracker/src/index.js` | `rowcrew` | ✅ deployed |
| Launchpad ×8 | the same `log-visit` beacon, next to their own MCP `/launchpad/view` one | `visitKey` per app in `src/data/sites.js` | ✅ per `leaderboard.js` |

> Notes:
> - benchonly (local was 39 behind + dirty) and fab-stats (feature branch + WIP)
>   were shipped via a `git worktree` off `origin/main` so only the beacon landed.
>   fab-stats already had a `PageVisitTracker` logging one visit/session to the
>   MCP ecosystem; that single log was redirected to the shared sink (not dup'd).
> - **rowcrew** was hiding at `prediction/Webapp/rowing-tracker` (repo
>   `rowing-tracker`), not a rowing-named folder.
> - **Launchpad** apps keep their own documented once-per-session MCP beacon
>   (`launchpad/CLAUDE.md`) for the launchpad console. The `log-visit` beacon is
>   a second, portfolio-only ping, so the board counts them the same way as
>   every other site.

## Adding a new site to the board

1. Add the site to `SITES` in `src/data/sites.js` with `group: 'flagship'` and
   a unique `visitKey` (plus `name`, `url`, `icon`, `color`). `BEACON_SITES`
   and the leaderboard roster are derived from that list.
2. Deploy azoni.ai first. `log-visit` stores only sources in the registry: a
   visit from any other source gets the same quiet 200, is not stored, and
   leaves an `[log-visit] unknown source` line in the function log.
3. Then ship the site's beacon: one POST per session of
   `{ "source": "<visitKey>" }` to `https://azoni.ai/.netlify/functions/log-visit`.
   A body without a string `source` counts as an azoni.ai visit and isn't
   logged, so check the field name.
4. Drop an icon in `public/images/` if it isn't there already.
