# Regression test maintenance

## Submission test ownership

| Path | Assertions and evidence |
| --- | --- |
| Development server | [e2e.spec.js](../tests/e2e.spec.js) checks the imperative summary request and fallback, saved WebP bytes, caption and payload. Development skips diagram generation. |
| Production build | [submission-build.mjs](../tests/submission-build.mjs) owns the location diagram SVG header, MIME type, public URL, caption and position before the user photo. The same test exercises a manual pin with Maps and GPS unavailable, a stalled primary, two failed providers, a damaged second photo and a lost response. All 14 cases passed on Pixel 5 and iPhone 13 profiles on 2026-12-20. Run `node tests/submission-build.mjs dist` after a production build. The test intercepts all external traffic. |
| Wizard and recovery | [submit-recovery.spec.js](../tests/ux/submit-recovery.spec.js) checks validation, keyboard focus, local persistence and checking Browse after a lost response. |

## Running tests

Run focused tests while editing, then use the integration matrix:

```powershell
# Pure geometry, data and speech-controller tests, once without a browser/server
npm run test:unit

# A browser feature on desktop
npm test -- tests/mapWorkspace.spec.js --project=chromium

# All pure cases once and browser cases on desktop and mobile Chromium
npm test

# Android/iPhone, light/dark, accessibility and approved screenshots
npm run test:ux

# Run one registered CI feature suite with the routine device matrix
npm run test:suite -- ux-browse
```

Playwright CI divides UX coverage into `ux-browse`, `ux-submit`, `ux-saved`,
`ux-navigation`, `ux-motion`, `ux-content`, `ux-actions`, and `ux-streetmix`.
Each suite runs Android Chromium and iPhone WebKit in light and dark themes.
`npm run test:suite -- <suite> [Playwright options]` runs an individual
registered suite locally; add `--full` to include the expanded device profiles.
The `regression-app`, `regression-diagrams`, and `unit` suites split the former
extended E2E job. The standalone advisory workflow selects suites by changed
files, uploads per-suite evidence, and builds one combined report. UX checks
report failures by default; `UX_ENFORCE=true` makes them fail that workflow but
does not block Pages deployment. The deployment workflow continues to require
the critical test job.

Presentation connection coverage is registered separately as
`regression-presentation`. Its fresh-server config provides Chromium, Mobile
Chrome, and WebKit projects. The ordinary regression and UX configurations
explicitly disable presentation socket probing so their existing polling tests
remain deterministic. The connection suite's default is socket-on; use
`PRESENTATION_SOCKET_TEST_MODE=off` for the fresh-server fallback assertion.
Both modes select tagged tests and can be checked without starting Vite:

```powershell
npm test -- --config=playwright.presentation.config.js --project=chromium --list
$previousSocketTestMode = $env:PRESENTATION_SOCKET_TEST_MODE
try {
  $env:PRESENTATION_SOCKET_TEST_MODE = 'off'
  npm test -- --config=playwright.presentation.config.js --project=chromium --list
} finally {
  if ($null -eq $previousSocketTestMode) {
    Remove-Item Env:PRESENTATION_SOCKET_TEST_MODE -ErrorAction SilentlyContinue
  } else {
    $env:PRESENTATION_SOCKET_TEST_MODE = $previousSocketTestMode
  }
}
```

These connection tests mock the presentation API and WebSocket with the
Playwright fixture. They do not replace the local Firestore emulator smoke
against the actual backend. See [presentation WebSocket transport](presentation-websocket.md)
for socket setup, fallback behavior, and the opt-in ten-minute soak.

Browserless Playwright cases are tagged `@unit` and run in the `unit` project.
Mixed files keep shared fixtures together, but their pure cases do not run in
the device projects. When filtering by title, select the intended project and
exclude unit cases for a browser run: `--grep` overrides the project's selection
filter. For example:

```powershell
npm run test:unit -- tests/speechRecognition.spec.js
npm test -- tests/speechRecognition.spec.js tests/e2e.spec.js --project=chromium --grep speech --grep-invert @unit
```

Regression artifacts live in `test-results/regression`; UX artifacts live in
`test-results/ux`. Keeping these separate prevents one runner from clearing
another runner's active traces.

The regression runner uses the same Vite configuration as the UX runner to
disable HMR. Test artifacts and concurrent edits must not reload a page during
a journey or replace the shared map.

### Toolbar screenshot review, October 20, 2026

Reviewed the former horizontal toolbar and the current 72 × 72 circular List
button introduced by the committed UI redesign. The iPhone, narrow, landscape,
and desktop baselines still showed the removed 290/332 × 46 toolbar. Reviewed
fresh light/dark captures for all eight profiles: the List icon and label are
legible, centered, and contained in the circular button. Updated only these
eight stale baselines; the Android baselines already matched the new control.
The user confirmed that trays retain their 12px bottom clearance and journeys
should use the trays' Close buttons before activating covered map controls.

## Coverage retained after the October 2026 assessment

- Deterministic workspace navigation checks toolbar behavior, manual/system
  theme selection, actual camera restoration and GPS recentering, sorting,
  scrollable details, and author persistence through submission.
- Workspace tests retain a single shared map across navigation, location
  pinning and locking, map/GPS failure, and submission retry.
- Submission HTTP tests retain assistance request payloads, loading and
  acceptance/discard behavior, generated summaries, summary-service fallback,
  photo upload payloads and speech recovery. Both local Overpass proxy paths
  and direct interpreter requests are intercepted for thumbnail generation.
- The maintained UX journeys own responsive navigation, focus, bounded layout,
  photo navigation/captions, editing, upload failure and recovery. Detail photo
  tests cover the current accordion and accessible lightbox.
- Current and Version Two each have an offline browser/download smoke.
  Current also checks embedded agency logos in rasterized output. All gallery
  fixtures are validated without a browser.
- Rail overlay tests model managed tiles, geometry reuse, fractional zoom,
  wrapping, label lifecycle, released tiles and disposal.

The deleted checks covered storage operations performed by the test itself,
historical whole-file hashes and splice samples, obsolete detail photo toggles,
or incidental layout and fixture ordering. Meaningful geometry, attribution,
escaping, authentication, race/retry, accessibility and guardrail coverage stays.

Use assertions about usable controls, persisted application state, recovery,
accessible content and rendering correctness. Avoid freezing exact utility
classes or source serialization. Animation checks use perceptible tolerances
and endpoint/reduced-motion assertions. Screenshot baselines remain
review-controlled and were not regenerated.

This work preserves both renderer features. Blocked microphone coverage checks
the current actionable error and editable text; adding keyboard-dictation
guidance remains a separate product decision.

## Storybook coverage ownership

The October 24, 2026 cleanup removes repeated decorative CSS expectations from
Storybook tests. Tests should protect an agreed contract or a known defect,
rather than freeze every value produced by the current stylesheet. Palette,
radius, shadow, typography, gradient implementation and pseudo-element geometry
changes are reviewed in the existing catalog/state screenshots. The catalog's
unapproved screenshots remain candidates, with `visual-review-pending`; no
baseline was approved as part of this cleanup.

| Concern | Owner after cleanup |
| --- | --- |
| ContentRow and Toolbar content, accessible actions, disabled states and emitted events | Adjacent `.stories.js` play functions; the duplicate HeaderBar and toolbar browser specs were removed. Catalog screenshots retain their appearance review. |
| Button click/keyboard behavior and disabled suppression | ActionButton and MapControlButton story play functions. \`tests/storybook/action-button.spec.js\` retains presentation-specific label/icon, native focus and disabled checks plus state screenshot candidates. Old button IDs are tracked in \`docs/storybook-id-migration.md\`. |
| Theme and surface token mapping | Representative ActionButton Text and ContainedSection story assertions. Consumers check passed surface levels instead of repeating exact palette values. |
| Published Colors reference and contrast | `tests/storybook/colors-doc.spec.js`; token exports use current shared values rather than copied hex literals. |
| Tab selection, selected panel, keyboard focus, padding and Browse List sorting/bookmarks | Toolbar tabs mode, Tab Navigation and Browse List story play functions. Tab seams and inactive-tab appearance are reviewed visually. |
| Usable geometry and focus indicators | ContentRow row-wide action bounds, joined input/action bounds, input containment, drawer edge/drag checks and IdeaRow keyboard focus indication. |
| Modal solid border and independent scrolling | FloatingModal story assertions retain the explicitly requested solid border on each side, without fixing its thickness, plus scrolling-container behavior. |
| Recommendation save labels | ActionCard preserves the established accessible names by user direction. Axe reports visible-label mismatch for “Save”/“Saved” versus “Add to My actions”/“Remove from My actions”; the finding remains unsuppressed in its direct stories. Staging's recommendation list now uses ActionRow. |
| Hidden ActionRow contrast | Direct ActionRow stories retain the maintainer-confirmed 50% opacity on the entire hidden row. Axe reports insufficient contrast; the check remains enabled and the finding is recorded. |
| Main app FloatingModal migration | `tests/floatingModalMigration.spec.js` covers the staging modal configurations, saved-panel exits, settings focus, announcements and photo draft/navigation behavior. Existing app journeys retain routing, persistence and cross-component assertions. |
| Rendering, isolation and screenshot review | `tests/storybook/catalog.spec.js`; storage/network isolation and page error checks remain. |

The current machine-readable source/state inventory lives in
`docs/storybook-coverage.json`. `npm run storybook:coverage -- --built`
checks it against the built index. Story interaction/a11y outcomes, screenshot
candidate counts, visual reviews and approved baselines are separate measures;
see `docs/ui-refactor-validation.md` for the current run receipts and review
gaps.

Application routing, persistence, recovery, map and cross-component journey
assertions were outside this cleanup and remain with their existing suites.

### Staging detail and Browse contracts, October 27, 2026

The user chose the staging detail toolbar without a Refresh idea action, and
chose to keep Close and detail content active while an idea loads, without the
former loading announcement. `tests/ux/detail-navigation.spec.js` now checks
the loading contract against a held request; `Screens/Idea` also has a loading
story. The user also chose staging's native title tooltips for now; a separate
Storybook tooltip design is planned later. The former combined navigation test
is replaced by the held-request loading journey and a native-title/focus check;
the retired Refresh, inert-content, announcement and custom-tooltip assertions
reflect the user's choices. An absent `aria-busy`
attribute represents the same settled
state as `aria-busy="false"`; journey assertions now wait until it is not true.

`Screens/Browse` checks that the empty message is suppressed during loading,
and the Browse List story checks its independently controlled empty state.
The bookmark journey retains a check of actual Newest ordering when denied GPS
leaves Nearby selected, as the user confirmed. The workspace journey checks
staging's confirmed 8 px spacing, and the map-settling journey retains its
single-settle assertion as requested. Detail photo journeys check the confirmed
exclusive section pills. See `docs/ui-refactor-validation.md`
for evidence and current verification status.

For the user-confirmed staging Tray, `Tray.stories.js` owns its native handle,
flick and snap behavior in isolation (10 light/dark story checks passed after
the coordinated resize change); the detail-reading journey retains application
integration, wheel-boundary, handle and map-visibility checks. The old 22 px
handle, body-swipe and hover-hint assertions were retired by user decision.
The detail-tray journey checks fitting and section changes at narrow, tall and
landscape sizes; long-detail scrolling remains covered by workspace navigation,
and photo switching and focus remain covered by the detail-photo journeys.
The user also chose staging's immediate map-visibility switch, now checked at
both tray positions in place of the old intermediate fade assertions.
The mobile representative journey checks the direct staging list and contact
links at narrow and landscape sizes; the former areas and full-sheet checks
were retired by user direction. Nearby restoration checks the visible idea and
its offset rather than a fixed pixel scroll value when a status message appears.

Cleanup verification: JavaScript syntax checks passed for all 28 remaining
story/spec files, the isolated Storybook build passed, and the browser config
discovered 360 tests across six files. `git diff --check` passed. The component
run executed no tests: system Chrome could not reach Vitest's local server in
the sandbox (`ERR_NETWORK_ACCESS_DENIED`). Interaction/accessibility results
therefore still need a run in an environment that permits local browser access.
Build, discovery and run logs are in `test-results/storybook-cleanup/`.
