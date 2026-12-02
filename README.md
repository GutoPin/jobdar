<h1 align="center">Jobdar</h1>

<p align="center">See whether you can apply before you read the job post.</p>

<p align="center">
  <a href="https://github.com/GutoPin/jobdar/actions/workflows/ci.yml"><img src="https://github.com/GutoPin/jobdar/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/GutoPin/jobdar" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="saving two posts from a Hacker News thread and moving one to Applied on the board" width="860">
</p>

Jobdar is a Chrome and Firefox extension that puts a line above each job post: the stack, the salary, whether
it is remote, where they hire from, the time zone and visa sponsorship. It works on Hacker News "Who is
hiring?" threads and on job pages hosted by Greenhouse, Lever and Ashby. The interface is in Spanish.

![A job post on Hacker News with the Jobdar label above it](docs/screenshots/thread.png)

Posts can be saved to a board (Saved, Applied, Interview, Offer, Rejected) with notes, search and filters,
and the board exports to CSV or JSON. With a profile filled in, each post also gets a score from 0 to 100
and the reasons for it: "4/6 de tu stack · remoto · no acepta LATAM".

## Why

A post can say "remote" and still not be open to you. The tests use 15 real posts from Hacker News, and ten
of them say remote. Four of those ten rule out all of Latin America, a fifth takes Brazil but no other country
there, and four give no salary. They were picked to give the parsers hard cases, so this is no survey of the
market, but finding each of those things out meant reading the post.

Jobdar reads posts with a dictionary of technologies and parsers for salary, work mode, location and visa.
They get things wrong at times, so every value they find is shown next to the post it came from. If they
find no salary, work mode or location, an optional step can send that one post to the Claude API with your
own key. It is off by default.

## Install

Not in the stores yet. To build it you need Node 24 and pnpm 11. Firefox has to be 140 or later.

```sh
pnpm install
pnpm build          # Chrome: .output/chrome-mv3
pnpm build:firefox  # Firefox: .output/firefox-mv3
```

Chrome: open `chrome://extensions`, turn on Developer mode, choose Load unpacked and pick
`.output/chrome-mv3`.

Firefox: open `about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on and pick
`.output/firefox-mv3/manifest.json`.

Then open the extension's options to fill in your profile.

![The profile page](docs/screenshots/profile.png)

## Privacy

- No server, no account, no analytics. Saved posts, your profile and your settings are kept in the
  browser's own storage for the extension.
- The extension only reads the page you have open, and only on `news.ycombinator.com/item`,
  `job-boards.greenhouse.io`, `jobs.lever.co` and `jobs.ashbyhq.com`. It asks for no other permission.
- It makes no network requests, with one exception that is off by default. If you switch on the
  optional AI and enter your own Claude API key, pressing "Completar con IA" on a post sends the text
  of that one post to the Claude API (Anthropic). Your profile and your saved posts are not sent.
  Values filled in that way are marked "(IA)".
- The label is added to the page itself, so scripts of the site you are on could read what it shows,
  including the score and the reasons that come from your profile.

The full text is in [docs/privacy.md](docs/privacy.md).

## Limitations

- It reads English posts best. Spanish is covered in part.
- Cities are not known yet: "New York or Toronto" gives no location limit. US states are not read
  either.
- Salaries are compared only in the currency of your minimum salary. There is no currency conversion.
- The time zone in your profile is stored but does not change the score yet.
- LinkedIn is not supported: its rules forbid extensions that change how the page looks. Wellfound is not
  supported either. Job boards embedded in a company's own domain are not read.
- A site can change its HTML at any time. When an adapter stops finding the post, a generic reader
  takes over and gets less.
- The optional AI has only been run against a stand-in for the API, never with a real key.
- In Firefox, Hacker News, the board and the profile have been checked by hand. The other sites and the
  AI have not, and the browser tests run in Chromium only.

## Development

```sh
pnpm dev            # Chrome, reloads on change
pnpm dev:firefox

pnpm lint
pnpm typecheck
pnpm test           # unit tests
pnpm e2e            # builds, then runs the extension in Chromium (first: pnpm exec playwright install chromium)
pnpm zip            # .output/jobdar-<version>-chrome.zip
pnpm zip:firefox    # the Firefox package and the sources archive Mozilla asks for
```

The reasons behind the design, and what each one costs, are in [docs/decisions.md](docs/decisions.md).

The screenshots were taken on saved copies of real pages, with company names changed.

## License

[MIT](LICENSE)
