# Decisions

What was chosen, why, and what it costs.

## Phase 0 · Project base

### WXT as the extension framework

The extension has to run in Chrome and Firefox from one codebase. WXT builds both from the same
source, generates `manifest.json` from the files in `src/entrypoints/` (so the manifest cannot drift
from the code) and reloads the extension during development. The alternatives were CRXJS (a Vite
plugin aimed mainly at Chrome), Plasmo (same idea, but built on Parcel, while Vitest already puts
Vite in this project) and a hand-written manifest with plain Vite (full control, but every browser
difference becomes our code). Cost: WXT is still 0.x, so a minor version can break things, and the
folder layout follows its rules.

### Firefox also builds as Manifest V3

WXT targets MV2 for Firefox unless told otherwise; `manifestVersion: 3` in `wxt.config.ts` overrides
that. Both browsers then share the same manifest keys (`action`, `host_permissions`), so there is
one permission model to reason about and test. Firefox MV3 still runs the background as an event
page instead of a service worker; WXT hides that difference. Cost: Firefox MV3 needs an explicit
add-on ID (`browser_specific_settings.gecko.id`). It cannot change once the
add-on is published.

### Type checking is its own CI step (`tsc --noEmit`)

Biome lints and formats but does not check types, and Vite removes types without checking them.
Without this step `strict` would never be enforced. `tsconfig.json` sets `strict` and
`noUncheckedIndexedAccess` itself instead of relying on what WXT generates. The second flag gives
`match[1]` the type `string | undefined`, which matters in parsers built on regular expressions.

### Dependencies arrive with the phase that first uses them

Phase 0 installs WXT, React, TypeScript, Biome and Vitest. Tailwind, Zod, Dexie and Playwright are
in the planned stack but stay out of `package.json` until code needs them.

## Phase 1 · Extractors

### `extractJob(text, from)` takes the page data as a second argument

The first sketch was `extractJob(text)`, but a post's URL and the time it was read are not in its
text, and reading the clock inside the function would make it impure and untestable. The adapter
passes them in.

### A salary needs an explicit currency

`currency` is required in the data model, and a guessed currency is worse than no salary: "200k -
325k" gives nothing. Cost: real salaries are missed when the post leaves the currency out. Those
cases are what the optional AI step is for.

### An amount is checked against its surroundings, not just its shape

`$125M raised` and `$120k–$150k` look alike to a pattern. Amounts in millions or billions are
dropped, as are amounts with words like "raised" or "bonus" right before or after, amounts outside a
plausible range for their period, and amounts under 10,000 with no period (they could be monthly, a
stipend or a price).

### The stack dictionary has three kinds of alias

Most match in any casing (`k8s`). Some match in exact casing only (`TS`, `Go`, `Swift`), because the
lowercase word is ordinary English. A few only count as an item of a list (`R`, `C`, `Spring`,
`Phoenix`), because even capitalised they are a letter, a season or a city. Cost: "Go" at the start
of a sentence can still slip through.

### General fields are not technologies

"Machine learning", "AI" and "REST" are left out of the dictionary: they would match almost every
post and say little about fit.

### A country counts only when the post ties it to the role

That means next to the word remote ("Remote (US)", "US Remote"), as a header field of its own, in
the header of an office job, or in a sentence about who may apply ("must be based in", "US
citizens"). A country in the company description does not count. `acceptsLatam` is `false` only when
every stated limit leaves Latin America out, and `unknown` when the post states none. Cost: there is
no list of cities, so "Berlin | ONSITE" yields no location.

### Time zone phrases are removed before looking for places

"Remote (US time zones)" is a schedule and not a limit on where you live, so it fills `timezone` and
leaves `locations` empty.

### The first line outranks the body for the work mode

Headers say "ONSITE" on purpose; bodies mention remote colleagues in passing.

### Remote wins when it is one of the options

"ONSITE in Bellevue, Staff role also REMOTE (US)" is labelled remote, limited to the US. For someone
who cannot move, the remote option is the one that decides whether the post is worth reading. Cost:
the label hides that the other roles are on site.

### Known misses, left as they are

A range written backwards ("$180k - 160k") is read as the first amount alone. A post edited to say
it is closed is still labelled.

### Fixtures are real posts with the expected result written first

Fifteen posts from the November 2026 "Who is hiring?" thread, with companies, people, emails and
links replaced. Each expected value was written by reading the post before the extractors ran on it.
Technologies a reader sees but the dictionary lacks stay in the expectation under `notInDictionary`,
so the miss is on record and the test fails if the dictionary later learns them.

### A post with several roles gives one result

"UK (Remote) ... Germany (Remote)" becomes one post limited to both places. Splitting a post into
roles would need to know where one role ends, which the text does not mark. Cost: the label
describes the post, not each role in it.

## Phase 2 · Hacker News

### The adapter finds posts and nothing else, and every post gets a label

It returns every top-level comment that has text; every selector for the site stays in that one file
and every judgement in `extract/`. A first version hid the label when nothing could be extracted. On
the November 2026 thread that left 10 of 235 comments without one, most of them real posts written
as plain prose, and without a label there is no Save button. Cost of labelling all: an off-topic
comment shows an empty label with its Save button.

### The page of a single comment gets no labels

Board cards link there. On that page the top-level rows are replies to the post, so labelling them
would be wrong; the post itself is read on the thread, where it was saved.

### "Who wants to be hired?" is told apart by the thread title

It has the same address pattern, markup and author as "Who is hiring?", so a match pattern cannot
separate them. The content script loads on every Hacker News item page and leaves at once unless the
title says "Who is hiring". Cost: the script, React included (about 240 kB), is parsed on item pages
where it then does nothing.

### Each label lives in its own shadow root

A shadow root is a small sealed document inside the page: the site's CSS cannot restyle the label
and the label's CSS cannot leak into the site. A test injects hostile CSS into the page and checks
the label keeps its own color and size.

### One React tree for the whole page, one portal per label

A thread has more than two hundred posts. One tree means one copy of React's bookkeeping and one
place for shared state (which posts are saved); a portal lets that single tree draw into each shadow
root.

### The label is styled with plain CSS in pixels, not Tailwind

Tailwind sizes are in `rem`, which follow the host page's root font size, and some of its rules rely
on `@property`, which does not register inside a shadow root. The CSS goes in a `<style>` element in
each root because that behaves the same in Chrome and Firefox. Cost: a site whose content security
policy forbids inline styles could block it. Hacker News allows them, and the browser test runs
under the header the real site sends; each new site in Phase 4 has to be checked.

### System fonts, no bundled typeface

`@font-face` cannot be declared inside a shadow root, and Hacker News only lets fonts load from its
own origin. The popup and the board use the same fonts so the three surfaces look like one product.

### Fixed columns in the label

Work mode, place, salary, visa and stack sit at the same horizontal position on every post, so one
answer can be read down the whole thread. Color marks two answers only (who may apply, visa) and
always next to words, never alone. Below 620 px the columns fold.

### A post is selected by clicking its label or tabbing into it

The Save button is the only tab stop a label adds, so a thread gains one stop per post, not several.
The popup asks the tab which post is selected; with none, it gets the first one still on screen.

### The popup talks to the tab with `tabs.sendMessage`

It needs no permission, and it fails cleanly on a page the extension does not read, which is how the
popup knows to show its empty state. The answer is checked with Zod before use, because it was built
from a web page.

### Dependencies added

`jsdom` gives the adapter tests a document without opening a browser. `@playwright/test` loads the
built extension in Chromium. `@types/node` lets `tsc` check the Playwright files, which read the
saved page from disk. `tailwindcss` and `zod` were planned
from the start.

### Browser tests never reach the network

Hacker News is served from the saved page with the real site's security header, and every other
request is refused.

### The toolbar popup is tested as a tab

Playwright cannot reach the popup the toolbar opens, and the same page opened as a tab sees itself
as the active tab. The test replaces that one answer ("the active tab is the thread") and leaves the
rest real: the message to the content script, the rendering and the save.

### Interface texts live in `src/lib/strings.ts`, in Spanish

One file to review and, later, to translate.

## Phase 3 · Saving and the board

### Only the extension's own origin opens the database

IndexedDB belongs to an origin. A content script runs inside the page's origin, so a database opened
there would be stored under Hacker News, readable by the site and split per site. The content script
sends a message; the background checks it and writes.

### Every store request is checked with Zod first

The sender can be a script running in a web page. Beyond shape, the link must be `http` or `https`,
because the board renders it as a link. A test compares the schema with the `JobPost` type so the
two cannot drift apart.

### The service worker keeps nothing in memory

The browser stops it when idle and starts it for the next message, so its listener is registered at
start and the database is the only state.

### Saving a post again keeps the user's work

What was read from the page is refreshed; status, notes and the time of the last change stay.

### Schema version 1 indexes only the id

The board holds hundreds of posts at most and filters them in memory. A later change adds
`db.version(2)` with an upgrade function and leaves version 1 in place; there is no migration yet
because there is nothing to migrate from.

### The board reads with a live query

Dexie runs the query again when the table changes, also when the change came from another tab, so a
post saved on Hacker News appears on an open board.

### Drag and drop is the browser's own, plus a select on each card

No library. The select does the same from the keyboard and on touch screens. Only the top of a card
drags, because text inside a draggable element cannot be selected with the mouse and the notes sit
below.

### Notes are saved on every keystroke

Closing the tab cannot lose them. Cards are ordered by when the post was captured, so typing a note
does not move the card.

### The salary filter is "states a salary"

Saved salaries mix currencies and pay periods, and comparing them needs exchange rates: a network
call, which the extension does not make, or a table that goes stale. A real comparison belongs to
Phase 5, against the currency of the user's profile.

### CSV follows RFC 4180 and disarms formulas

A cell that starts with `=`, `+`, `-`, `@`, tab or return gets an apostrophe in front, because a
spreadsheet would run it and the text came from a web page. The download adds a byte-order mark so
Excel reads accents. Export writes everything saved, whatever the filters show.

### Still no permissions

Downloads use a link to an in-memory file, and the board opens from a plain link, so the manifest
asks for nothing beyond the content script's site.

### `fake-indexeddb` for tests

Node has no IndexedDB; this lets the storage tests run with the rest instead of only inside a
browser.
