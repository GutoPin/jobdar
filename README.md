<h1 align="center">Jobdar</h1>

<p align="center">See whether you can apply before you read the job post.</p>

<p align="center">
  <a href="https://github.com/GutoPin/jobdar/actions/workflows/ci.yml"><img src="https://github.com/GutoPin/jobdar/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/GutoPin/jobdar" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="filtering a Hacker News thread, dismissing a post, saving two and moving one to Applied on the board" width="860">
</p>

Jobdar reads job posts in Chrome and Firefox. On Hacker News "Who is hiring?" threads and on pages hosted
by Greenhouse, Lever and Ashby it adds a line above the post: stack, salary, remote or not, where they hire
from, time zone, visa. On any other site, click the icon. The interface is in Spanish if
your browser is, and in English otherwise.

![A thread on Hacker News with the filter bar and a label on each post](docs/screenshots/thread.png)

With a profile filled in, every post gets a score from 0 to 100 with its reasons: "4/6 of your stack,
remote, does not accept LATAM".

A thread has a bar on top. Keep only the posts that accept your country, search them, dismiss the ones you
do not want, and come back tomorrow for the new ones.

Saved posts go to a board (Saved, Applied, Interview, Offer, Rejected) with notes. After ten days without
moving an application, it asks you to follow up. CSV and JSON export; JSON can be imported again.

![The board](docs/screenshots/board.png)

## Why

A post can say "remote" and still not be open to you. The tests use 15 real posts from Hacker News, and ten
of them say remote. Four of those ten rule out all of Latin America, a fifth takes Brazil but no other country
there, and four give no salary. They were picked to give the parsers hard cases, so this is no survey of the
market, but finding each of those things out meant reading the post.

The reading is done by a dictionary of technologies and a set of parsers. They get things wrong at times, so
every value is shown next to the post it came from. If they find no salary, work mode or location, an
optional step can send that one post to the Claude API with your own key. It is off by default.

## Install

Not in the stores yet. The packages are on the [releases page](https://github.com/GutoPin/jobdar/releases/latest).

Chrome: download [jobdar-chrome.zip](https://github.com/GutoPin/jobdar/releases/latest/download/jobdar-chrome.zip)
and unzip it into a folder you will keep. Open `chrome://extensions`, turn on Developer mode, choose Load
unpacked and pick that folder.

Firefox, 140 or later: download
[jobdar-firefox.zip](https://github.com/GutoPin/jobdar/releases/latest/download/jobdar-firefox.zip). Open
`about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on and pick the zip. The package is not
signed, so Firefox drops it when it closes and you load it again each time.

### Build it yourself

You need Node 24 and pnpm 11.

```sh
pnpm install
pnpm build          # Chrome: .output/chrome-mv3
pnpm build:firefox  # Firefox: .output/firefox-mv3
```

Load `.output/chrome-mv3` in Chrome, or `.output/firefox-mv3/manifest.json` in Firefox, the same way.

## Use

### 1. Fill in your profile

It opens when you install Jobdar; later it is in the icon's popup. Your country and stack are what the score depends on
most. The minimum salary is optional. If you would move for a job that sponsors a visa, tick that box: an
office abroad that sponsors one is no longer ruled out. Reload any job page that was already open.

![The profile page](docs/screenshots/profile.png)

### 2. Read a hiring thread

Open the month's "Ask HN: Who is hiring?". Each post gets a line:

| On the line         | Meaning                                                       |
| ------------------- | ------------------------------------------------------------- |
| Green bar           | 70 or more                                                    |
| Red bar             | 20 or less; a post that rules you out never gets more than 20 |
| Gray bar            | In between, or no profile yet                                 |
| "US only"           | They hire from there only                                     |
| "3/6 of your stack" | The post names six technologies and you know three            |
| "New"               | Posted since your last visit                                  |

The bar on top filters the thread. "Show" keeps the posts that accept your country, or the ones that score
70 or more. "Contains" searches the text. "Dismiss" hides a post; "Show dismissed" brings it back. A
thread with several pages is filtered one page at a time.

### 3. Read a job anywhere else

Greenhouse, Lever and Ashby pages get the same line. On a company's own site, click the icon:

<img src="docs/screenshots/popup.png" alt="The popup with the score, its reasons and what the post says" width="320">

On a thread, click a post's line first and the popup shows that one.

### 4. Keep track of it

"Save" puts a post on the board, which opens from the popup. Drag cards between columns or use their
menu, and write notes on them. "Time to follow up" lists what has been in Applied or Interview for ten
days. Export a JSON now and then: it is the only backup, because nothing is kept outside your browser.

## Privacy

- No server, no account, no analytics. Saved posts, your profile and your settings are kept in the
  browser's own storage for the extension.
- It reads `news.ycombinator.com/item`, `job-boards.greenhouse.io`, `jobs.lever.co` and
  `jobs.ashbyhq.com` when you open them. Anywhere else it reads the tab you are on when you click its icon
  (`activeTab` and `scripting`), and nothing before that.
- It makes no network requests, with one exception that is off by default. If you switch on the
  optional AI and enter your own Claude API key, pressing "Fill in with AI" on a post sends the text
  of that one post to the Claude API (Anthropic). Your profile and your saved posts are not sent.
  Values filled in that way are marked "(AI)".
- The label is added to the page itself, so scripts of the site you are on could read what it shows,
  including the score and the reasons that come from your profile.

The full text is in [docs/privacy.md](docs/privacy.md).

## Limitations

- It reads English posts best. Spanish is covered in part.
- A city next to "remote" sets no limit, since it may only be where the company is.
- Exchange rates are from one day and written in the code. ARS, CLP, COP and PEN are not converted.
- LinkedIn is not read: its rules forbid extensions that scrape or change the page.
- A site can change its HTML at any time. When an adapter stops finding the post, a generic reader
  takes over and gets less.
- The optional AI has only been run against a stand-in for the API, never with a real key.
- The browser tests run in Chromium and do not cover the toolbar icon, which was checked by hand in
  Chromium and Firefox. The rest of Firefox was too, except for the AI's answers.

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
