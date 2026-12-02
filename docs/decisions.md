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

One file to review and, later, to translate. Place names are translated only when shown: saved
posts and exports keep the names the extractors give.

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

### Removing a saved post asks first

The notes go with it and there is no undo. A label that was already open keeps saying "Guardada" until
its page is reloaded.

## Phase 4 · More sites

### An adapter writes the text the way a Hacker News post is written

First line: company, title and the page's own fields (location, team, workplace type) joined with
`|`; then the description. The extractors already trust a first line of that shape over the body, so
no extractor knows which site the text came from.

### Only the post is read

Greenhouse puts the application form on the same page, and its phone field lists every country in
the world. The text reader skips forms, buttons, menus and scripts, and each adapter starts from the
description, not from the page.

### A place in the header wins over places in the body

Found by running the extractors over 127 real descriptions from the three services' public listings:
a job whose location field said "Remote, Canada" came out as open worldwide, because the company's
standard text says "Remote-Global". When the header names a place, the body cannot widen it. On the
235 Hacker News posts used before this changed three results, none for the worse.

### Other misses the same sweep found, all fixed with a test first

A benefit read as the salary ("Fertility HRA (up to $10,000 per year)"); "Global" in a job title
read as "worldwide"; the company's own name listed in its stack on GitLab's and Supabase's posts;
salaries written with cents.

### One job, one address

The link kept is origin plus path. People arrive with tracking tails (`?gh_src=...`), and the id of
a saved job is a hash of its link and title: without this the same job would be saved twice.

### Some pages draw themselves, so the content script keeps watching them

Ashby arrives empty and Greenhouse's board opens a job without loading a page. For those sites a
`MutationObserver` asks for a new scan, at most one every 150 ms. A scan is safe to repeat: the same
post keeps the same label (and its "saved" state), a post that is gone loses it, a label the site
removed is put back, up to ten times per address so the extension never fights a page over it.

### It watches the document, not its body

Found on the live Greenhouse page: React sometimes throws away the whole `<html>` element and builds
a new one. An observer on the old `<body>` saw nothing and the label stayed in a page that was no
longer on screen.

### On Greenhouse the label goes inside the description's own HTML

Greenhouse's page is drawn by the server and again by React, which checks every node against what it
expected ("hydration") and discards the page on a difference. With the label next to the
description, six of six loads of a live job ended in that error; without the extension, none of six.
The description's HTML is inserted as it comes and React does not look inside, so the label is now
its first child: zero of six, against one of six for the bare page.

### A generic reader for when a site changes

It reads the `JobPosting` data many sites publish for search engines and, failing that, the first
heading and the main content. It is used when an adapter recognises the address but finds nothing.
On a site that draws itself it waits three seconds first: a page that is still loading has not
failed. It is never used on a Hacker News thread, where reading the whole page as one post would be
a guess.

### Lists of jobs and application forms get no label

Each adapter accepts only the address of one job. Lever's form lives at `/apply` under it and
repeats the job's header.

### The manifest names whole hosts for the three boards

The script has to be there already when a job opens from the list without loading a page. It still
asks for no permissions; a test reads both built manifests and compares their hosts with the list of
adapters.

### Fixtures are real pages, trimmed

One per site, saved after it finished drawing, without scripts, styles or images, with the company
renamed. The end-to-end tests serve them under the directives of each site's real security policy
that could stop a label, and draw Ashby's page late the way its own code does.

### Checked once against the live sites

The built extension on one live job of each: label present from the first second to the eighth, none
on Lever's form or Ashby's list, no console error that the bare page does not also give. This is a
manual check, not part of CI.

### Known misses

Cities are still unknown: "New York, NY / Toronto" gives no limit, and neither does "Bangalore,
India" on a remote role. US states are not read ("California, Washington, and Oregon only"). "Middle
Eastern timezones" comes out as "Eastern timezones". Boards embedded in a company's own domain are
not read. The generic reader puts its label next to the heading, which on a redesigned Greenhouse
could trip the same React check.

### LinkedIn is left out

Its [help page](https://www.linkedin.com/help/linkedin/answer/a1341387) says it does not permit browser
extensions that "scrape, modify the appearance of, or automate activity" on the site, and that members
who use them risk losing their account. The label changes how the page looks. Someone looking for a job
cannot afford that risk for a summary line.

### Wellfound is left out for now

It shows jobs to a logged-in session only, and its terms restrict copying content. Saving a post would
copy part of it.

## Phase 5 · Fit with the profile

### Four questions with fixed weights

Stack 40, location 25, remote 20, salary 15. Each question gets all of its weight when the post
fits, none when it does not, and half when the post does not say. A post silent about pay is not as
bad as one that pays too little, and not as good as one that pays enough.

### Stack is the share of the post's technologies that are in the profile

"4/6 de tu stack" means the post names six and four of them are in the profile; hovering the text
says so in full. The other reading, the share of the profile that the post uses, would lower the
score of anyone with a long profile.

### A question the profile leaves open is not asked

With no minimum salary, no stack, or remote not required, that weight is taken out and the others
fill the 100.

### A post the candidate cannot take never scores above 20

That is a post that does not hire where they live, or an office or hybrid role when the profile says
remote only. No amount of matching stack makes up for it. The ceiling is a maximum, not a fixed
value: a post that is also a poor match scores lower.

### Location is answered from the country

A table gives the regions each of 48 countries belongs to, in the names the extractor uses, so a
post open to "LATAM" or "Americas" is open to someone in Peru. The answer is "no" only when no place
in the post matches and the post really did set a limit. A list the post left open ("US and many
other countries") stays unknown.

### Salaries are compared per year and only in the same currency

A month counts as a twelfth of a year and an hour as one of 2080. There are no exchange rates: they
would need a network request or go stale. The top of the post's range is what is compared with the
minimum. "From 50k" below the minimum is unknown, because it says where pay starts and not where it
stops.

### The time zone is kept but not scored

The profile has one, as the data model says. What a post says about time zones is free text ("EST
±3h", "overlap with CET mornings") and comparing it with a zone name would be guessing. The form
says so next to the field.

### The score is worked out when it is shown and never stored

It is not a field of a saved post and is not in the exports. Changing the profile changes every
score, and the data model stays as it was.

### The profile is a second table, one row

Version 2 of the database adds it; version 1 data is untouched, and a test opens a version 1
database to prove it. The content script asks the background for the profile by message, the way it
asks what is saved, so the extension still needs no permission.

### The form lives in the extension's options page

The entry point is `options/`. The browser gives it a standard place (the extension's "Options"
menu), and the popup and the board link to it. It could move into the board with little work.

### Technologies typed in the profile go through the dictionary

"ts" becomes TypeScript, the same name a post gets, so a match is possible. A word the dictionary
does not have is shown as such and not saved: it could never match a post. In this field letter case
does not matter, although in a post "go" in small letters is a verb.

### What a site can see

The label lives in an open shadow root, so the scripts of the page it is on can read its text.
Before this phase that text was only what the post itself says. Now it also holds the score and its
reasons, which come from the profile: how much of the stack matches, whether the pay reaches the
minimum, and the name of the country. Nothing is sent anywhere by the extension, but a site could
read it. A closed root would hide it and would also hide the label from the end-to-end tests, so the
root stays open and the privacy text has to say this.

### Known limits

A tab that was already open shows the new score only after a reload. A country outside the table of
48 cannot be chosen. The weights are a first guess: fifteen fixtures pin the score in the tests, and
a real job search has not been run against them yet.

## Phase 6 · Optional AI

### Off until the user switches it on

The switch and the user's API key are one row in a third table of the extension's database (version
3). The key is never in an export and never reaches a script that runs inside a web page: such a
script can only ask "is the AI on?" and gets yes or no.

### One provider: the Claude API, with the user's own key

The request goes straight from the background to `api.anthropic.com`. There is no server of ours in
between.

### No new permission

The API answers requests from a browser origin, so the manifest is the same as before. This was
checked once for real, with a made-up key: the built extension sent the request and got "invalid
key" back, not a blocked request. The alternative was an optional host permission; it would add a
manifest entry and a browser prompt for nothing.

### Asked on a click, one post at a time

A thread has hundreds of posts and every request is paid for by the user, so nothing is sent until
they press the button on one label. The button is only there when the heuristics found no salary, no
work mode or no place.

### Visa and stack are not asked

Few posts mention a visa, so the button would be on almost every label. A stack answer would be read
back through the dictionary that already found nothing.

### What is sent

The text of that one post, as the adapter read it, and fixed instructions. Not the profile, not the
saved posts, not the address of the page. A text longer than 60,000 characters is not sent at all:
it comes from a web page and every character is paid for.

### The model rewrites; the parsers decide

The model answers three questions, each with a short phrase in a fixed form ("$120,000 - $150,000
USD per year", "Remote", "US, Canada") or null. Zod checks the shape of the answer. Then each phrase
is read by the same extractor that reads posts, written the way a post's first line is. A phrase the
extractor cannot read is dropped. So no number reaches the label that the tested code did not parse,
and places keep the names the score understands. The example phrases in the instructions are tested:
each one is read by the parsers.

### Only blanks are filled

What the heuristics found is never replaced. `fromAi` lists the questions that were really filled:
"salary", "remote", "locations". An empty list means the model was asked and nothing could be used,
and the button does not come back. No list means never asked.

### Marked wherever the value is shown

"(IA)" goes before the value on the label, in the popup and on the board. It goes before and not
after, because a long value is cut at the end of its column. The CSV has a `from_ai` column and the
JSON has the field.

### Saved posts

A post saved before asking is saved again with the answer. Saving a post again from its page keeps
what the AI filled in, because reading the page finds only what the heuristics find.

### Failures are named

Wrong key, rate limit, no connection, or another API error; the button stays and tries again. A
refusal, an answer cut short or an answer of the wrong shape counts as "found nothing".

### Twenty-five seconds, one try

Chrome stops a background worker whose request has waited 30 seconds. The request gives up at 25 and
is not retried on its own.

### The model is one constant

`claude-opus-5-5` at low effort, the SDK's documented default choice. A smaller model would cost
less per click. At list prices in November 2026 a click is roughly one or two US cents (an estimate
from the size of a post, not a measurement).

### New dependency: `@anthropic-ai/sdk`

The official client. It brings typed errors, a time limit, the structured answer checked against the
Zod schema, and it keeps up with the API (it already sends a newer version header and a different
key header than the ones in older examples). The price is size: the background script went from 188
kB to 608 kB. The script that runs inside pages does not include it (256 kB, 3 kB more than before),
and a test checks that. The alternative is about forty lines of hand-written `fetch`.

### The API's "fallback on refusal" is not used

It reruns a refused request on another model. A refused job post is treated as "found nothing"
instead, and the option could not be tried without a key.

### Not verified

No real answer has been seen: there was no key to test with. The request is built as the SDK
documents and is exercised against a stand-in API in the tests; the real API has only been seen
rejecting a made-up key. How good the model's phrases are on real posts is not measured.

### Known limits

For a post that is not saved, a reload forgets the answer, and asking again costs again. After a
reload the label of a saved post shows what the heuristics find while the board keeps the AI's
answer. The popup shows the marks but has no button of its own. The key is stored as plain text in
the extension's own storage, like everything an extension stores.

## Phase 7 · Launch

### Two drawings of the icon

A `j` whose dot is the blip and whose tail has a radar arc. At 16 and 32 px the arc turns to mush, so
those two sizes use a drawing without it. The sources are in `docs/icon`, the PNGs in `public/icon`,
and a test checks that both manifests list the five sizes.

### Screenshots come from the saved pages

Same fixtures as the browser tests, with company names already replaced. A screenshot of a live
thread would publish other people's posts and names.

### The sources archive is an allow list

Mozilla asks for the sources of a bundled extension. By default WXT packs almost every file in the
folder, local notes included. `wxt.config.ts` names what the build needs and nothing else.

### Zod runs without eval

Zod checks once whether it may build code at run time. The extension's security policy forbids it, so
Firefox logged an error on every page of the extension. `jitless` skips the check.

### Firefox, checked by hand

Firefox 159 with the build loaded as a temporary add-on: sixteen labels on the saved thread, a post
saved and still saved after a reload, a profile saved, a card moved on the board with a note, the
popup's empty state, and no errors in the console. The optional AI and the three job boards were not
tried there. None of this runs in CI.

### Firefox asks before the AI sends anything

Since Firefox 140 an extension declares in its manifest what data leaves the browser, and Firefox asks
the user. Jobdar declares none as required and two kinds as optional: the content of the page (one post)
and authentication data (the user's own API key). The question appears when the AI is switched on. The
background checks the answer on every request, so taking it back in Firefox's settings turns the AI off.
Cost: Firefox before 140 is not supported. Chrome has no such prompt; there the switch is the consent.

### What other extensions do

Looked up in December 2026. Teal (200,000 users) is a tracker with résumé tools, and its listing
mentions salary. HN Hiring Pro (302 users) filters a hiring thread by keyword. Neither listing mentions
telling people whether they can apply from their country, so that stays ahead of the salary on the
label. Both are in English; this interface stays in Spanish.
