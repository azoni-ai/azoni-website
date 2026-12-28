# azoni.ai

The code for [azoni.ai](https://azoni.ai), Charlton Smith's site: Charlton's work and background, consulting through Azoni LLC, and an assistant that answers questions about the work from facts Charlton wrote or checked, and says when it doesn't know.

## Stack

- React 19 and React Router 7, built with Create React App (`react-scripts` 5)
- Netlify hosting, with Netlify Functions (`netlify/functions`) for the server side and Edge Functions (`netlify/edge-functions`) for link-preview tags and noindex headers
- Firebase: Firestore holds the site's data, such as chat logs, the assistant's knowledge base, comments and settings. `firestore.rules` sets what the browser may read and write; the functions use `firebase-admin`.
- OpenAI, called directly, for the assistant's answers and its search (`text-embedding-3-small` embeddings), and for the build notes
- OpenRouter for other companies' models and the remaining agent and admin calls, and for the answers and build notes when no OpenAI key is set

## Run it locally

You need Node.js 22.7 or later (or 20.19+), because the Node tests import the site's ES-module files directly, and npm.

```bash
npm install
npm start
```

`npm start` runs the React dev server. `src/setupProxy.js` sends GET requests for a few public read-only functions, such as GitHub stats, blog posts and the home summary, to https://azoni.ai, so those parts show real data. Every other call under `/.netlify/functions`, including the chat, visit logging, admin and booking, gets an empty reply locally and never reaches production.

The functions read their secrets (`OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `FIREBASE_*`, `RAG_ADMIN_KEY` and the other names in `.env.example`) from the Netlify environment. Never put a secret in a `REACT_APP_*` variable: Create React App copies those into the public JavaScript.

## Tests

```bash
CI=true npx react-scripts test --watchAll=false   # React tests in src
node --test tests/*.cjs scripts/*.test.cjs         # functions, data and build scripts
```

## Build

`npm run build` runs `scripts/build.cjs`, which:

1. Runs the guard tests. `tests/route-coverage.test.cjs` checks that every route in `src/App.jsx` and every project page is served by a 200 rule in `public/_redirects` above its 404 catch-all, or redirected to a page that is. A route that only redirects inside the app needs a 301 to the same page. `tests/seo-coverage.test.cjs` checks that the sitemap and the edge noindex header match each project's visibility and the pages marked noindex.
2. Runs the Create React App build with only the public `REACT_APP_*` variables, then dates `build/sitemap.xml` from git with `scripts/sitemap-dates.cjs`. Each URL's `lastmod` becomes the date of the newest commit that changed that page's own files: its page component, the components it draws and the data it shows (for /resume also the PDF). Stylesheets, helpers and the files every page shares don't count. `<priority>` is dropped. `public/sitemap.xml` stays the list of URLs; when git can't answer, for example in a shallow clone, a URL keeps its date from there and the build log says why. The dating never fails the build.
3. Draws each page the sitemap lists with `scripts/prerender.cjs` and saves it under `build/pages`, where its rule in `public/_redirects` points. A visitor sees the page before the app has loaded, a reader that skips JavaScript gets the whole text, and React takes over what is on the screen (`src/index.js`). A page that can't be drawn fails the build. So the first thing a listed page shows can't depend on the browser, such as `window` or the time: put that in an effect. Every other address gets the empty app shell, `index.html`.
4. Runs `scripts/check-bundle-secrets.cjs`, which fails the build if a key-shaped string or a `REACT_APP_*` name that isn't on its public list shows up in the bundle.

Netlify runs the same command and publishes `build` (see `netlify.toml`).

## Layout

- `src/pages`, `src/components`, `src/hooks`: the React app
- `src/data`: site copy and figures
- `netlify/functions`: the assistant (`chat-core.js`, `chat.js`, `chat-stream.mjs`), booking, admin and data endpoints
- `netlify/edge-functions`: link-preview tags and noindex headers
- `firestore.rules`: what the browser may read and write in Firestore
- `tests`, `scripts`: Node tests and build scripts

## Contact

charlton@azoni.ai

## License

The code is under the MIT license (see [LICENSE](LICENSE)). The license doesn't cover the site's writing, photos, screenshots, or the azoni name and logo. Those stay all rights reserved.
