# Jobdar

A browser extension that reads the job post you are looking at and tells you whether it fits: stack,
salary, remote policy, time zone and whether they hire from your country.

Status: in development. It reads Hacker News "Who is hiring?" threads and job pages hosted by
Greenhouse, Lever and Ashby: each job post gets a one-line label, the popup shows the selected post in
full, and posts can be saved to a local board with columns, notes, filters and CSV/JSON export. With a
profile filled in (stack, country, minimum salary, remote only), each label also shows a score from 0
to 100 and the reasons for it. Wellfound, LinkedIn and the store releases are not built yet.

Everything stays in the browser, and the extension asks for no permissions beyond reading pages on
`news.ycombinator.com/item`, `job-boards.greenhouse.io`, `jobs.lever.co` and `jobs.ashbyhq.com`. It
makes no network requests, with one exception that is off by default: if you switch on the optional AI
and give it your own Claude API key, pressing "Completar con IA" on a post sends the text of that one
post to the Claude API to find a salary, work mode or location the built-in rules missed. Values
filled in that way are marked "(IA)".

## Development

Requires Node 24 and pnpm 11.

```sh
pnpm install
pnpm dev            # Chrome, reloads on change
pnpm dev:firefox

pnpm lint
pnpm typecheck
pnpm test           # unit tests
pnpm e2e            # builds, then runs the extension in Chromium (first: pnpm exec playwright install chromium)
pnpm build          # .output/chrome-mv3
pnpm build:firefox  # .output/firefox-mv3
```

To load a build by hand in Chrome: `chrome://extensions`, turn on Developer mode, Load unpacked, pick
`.output/chrome-mv3`. In Firefox: `about:debugging#/runtime/this-firefox`, Load Temporary Add-on, pick
`.output/firefox-mv3/manifest.json`.

Decisions and their trade-offs are in [docs/decisions.md](docs/decisions.md).
