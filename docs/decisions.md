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
