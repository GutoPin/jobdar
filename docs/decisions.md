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
