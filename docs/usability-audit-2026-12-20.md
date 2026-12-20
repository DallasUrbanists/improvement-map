# Improvement Map usability and reliability audit

20 December 2026 · [Staging](https://map-staging-143738155808.web.app/) · [Finding-by-finding ledger](usability-findings.json) · [Reproduction commands](usability-audit.md)

## What matters most

The audit added 27 entries to the [findings ledger](usability-findings.json), UX-012 through UX-038. At the time of the audit, 23 had local fixes, three needed a design decision and one was an open staging service issue. The evidence below predates the rollout.

During rollout preparation, the previous staging release returned an explicit attestation failure to headless desktop Chromium. Desktop Edge loaded four ideas. The registered provider uses a risk threshold of 0.5 and a token lifetime of one hour. No settings changed. The new client explains when the SDK temporarily blocks another attempt. The opt-in staging test now classifies exchange failures without logging credentials.

**An OpenStreetMap outage no longer has to stop an idea.** In the local production build, both providers could hang or fail and the app still sent the selected coordinates, description and user photo once. The confirmation explained why the map preview was missing. A separate [blank-browser submission](usability-evidence/2026-12-staging/manual-success.png) succeeded with Maps blocked, GPS denied, both Overpass providers down, and summary generation unavailable. The public API, browser verification and required uploads still need to work. Offline editing does not guarantee delivery.

**The main unresolved hosted risk is browser verification.** The staging list, idea, representatives, Streetmix and recommended actions worked in the two mobile profiles. In a fresh automated desktop Chromium session, Firebase App Check returned HTTP 403 before the app could fetch the list. Retry and a second run did not recover. This may be specific to automation. Reproduce in an ordinary desktop browser and compare staging App Check metrics with the failed exchange before changing configuration. No checks were bypassed.

**Short-screen submission was obstructed on staging.** At 568 × 320, Review stacked description, photos and Edit controls on top of one another. The local fix keeps navigation reachable, scrolls the content independently, and focuses the first invalid field. It also keeps the pin controls and the failure message usable with enlarged text.

| Staging or earlier build | Local fix |
| --- | --- |
| [Overlapping Review on staging](usability-evidence/2026-12-staging/staging-review-568x320.png) | [Reachable email field and actions](usability-evidence/submit-recovery/review-568x320-after.png) |
| [Partially exposed controls behind Review](usability-evidence/2026-12-staging/review-narrow-before.png) | [Covered controls removed from the tab order](usability-evidence/2026-12-staging/review-narrow-after.png) |
| [Pin at 320 × 568 with 200% text](usability-evidence/submit-recovery/pin-320x568-200-before.png) | [Pin with enlarged text](usability-evidence/submit-recovery/pin-320x568-200-after.png) |
| [Status at 568 × 320 with 200% text](usability-evidence/submit-recovery/status-568x320-200-before.png) | [Message and controls](usability-evidence/submit-recovery/status-568x320-200-after.png) |
| [Audience title and controls](usability-evidence/2026-12-staging/audience-before.png) | [Audience after layout changes](usability-evidence/2026-12-staging/audience-after.png) |

## What was tested where

The initial production check stopped at opening the map and list. The remaining hosted work used the [staging build](https://map-staging-143738155808.web.app/build-info.json) identified at test time as `e07eceb288c3c41be3245a40e571b286c2e104ae`. The working tree already contained a substantial UI refactor and differed from that deployment. All fixes and write-path tests were local. No hosted ideas, uploads, actions, presentations or designs were created or changed.

| Environment | Coverage |
| --- | --- |
| Hosted walkthrough | 40 screens across Pixel 5 light at 393 × 727, WebKit iPhone 13 dark at 390 × 664, and desktop Chromium dark at 1440 × 900, plus short-screen rotations. Welcome, Browse, search bar, list, settings, saved panels, presentation entry points, location, photos, description and review. |
| Hosted service checks | The three read-only map checks passed. This first pass blocked all POSTs, including Firebase verification. Its empty list could not diagnose service health. A separate run allowed only normal verification exchanges and read-only app access. Two of three profiles completed the full related-service walkthrough. Hosted presentation features were disabled. |
| Local interactive checks | Chromium and WebKit with simulated devices, real application routing, synthetic contacts, suggestions and files. Local service fixtures allowed deterministic slow, offline, stale, malformed, missing, denied and partial responses. TV, remote and audience synchronization were tested with local sessions. |
| Local production assets | The compiled app ran in two mobile engines against intercepted services. The service-worker test used a real Chromium service worker, separate from the intercepted wizard runs. |

The [staging idea](usability-evidence/2026-12-staging/staging-detail.png) was a synthetic record dated December 2029 with no address. The [representatives](usability-evidence/2026-12-staging/staging-representatives.png), [Streetmix](usability-evidence/2026-12-staging/staging-streetmix.png) and [recommended actions](usability-evidence/2026-12-staging/staging-actions.png) services returned successful reads with empty or ungenerated content. These screens show what a person could do next. Contact results, generation and recovery were exercised with local fixtures. The future date belongs to the fixture.

## Where a user journey can fail

| Dependency | What the local changes do | What still depends on the service |
| --- | --- | --- |
| Maps SDK, Places, geocoding and GPS | Limit initial map loading to 12 seconds and GPS to 10 seconds. Load address services separately. Ignore late lookups after a newer search, edit or gesture. Offer [GPS or explicit coordinates](usability-evidence/2026-12-staging/manual-pin.png) when the map fails. Returning to Locate restores the confirmed pin. | An unavailable map cannot show the streets. People need a known coordinate or a usable GPS result. No default location is silently accepted. |
| OpenStreetMap via Overpass | Allow 3.5 seconds per provider within an 8-second acquisition budget. Try the second provider, then omit the optional diagram and [explain the omission](usability-evidence/2026-12-staging/osm-outage.png). | The diagram renderer, deliberate cancellation and upload failures remain distinct from missing OSM data, per the [staging acceptance rules](deployment/firebase-staging.md#validation-and-live-acceptance). |
| Writing assistance | Limit summary generation to 5 seconds and fall back to a description excerpt. Preserve editable text if a rewrite fails. | Speech and remote rewrites can be unavailable. Typing remains usable. |
| App Check and upload signing | Stop waiting for verification or an upload URL after 15 seconds per step. Validate both URLs before a PUT. Decode restored images before requesting any upload and keep the photo number in the error. Limit a PUT to 60 seconds. | Verification and requested uploads cannot be skipped. A later network failure can leave an uploaded file without a saved idea. No server cleanup was added. |
| Save API | Block rapid duplicate clicks. Limit the save request to 30 seconds. Only a confirmed ID clears the draft. A [lost response](usability-evidence/2026-12-staging/save-unconfirmed.png) prompts the user to check Browse. That handoff refreshes the list. | A manual retry may duplicate a save if the first write succeeded and has not appeared yet. Server-side idempotency and a receipt lookup would resolve that uncertainty. |
| List, details and related services | Label cached results, preserve newer responses, distinguish service errors from empty results, retry failures, and keep contact, saved and recommendation screens usable. A recent receipt helps open a just-submitted idea while list propagation catches up. | Fresh results, generation, publishing and live sessions need their servers. A first visit during an outage may have no cached data. |
| Local storage and PWA | Preserve valid draft text when images exceed quota and tell the user to reattach omitted images. Protect unreadable preferences and saved records. Bundle fonts and icons locally. Separate optional diagram assets from shell installation and validate responses before caching. | Offline startup requires a previously installed shell. Private browsing, storage limits and eviction can remove local data. No background sending or offline queue was introduced. |

## Interaction and accessibility review

- **Browse and search.** Search results support keyboard selection and dismissal. Suggestions no longer obscure a live settings target. Address-bar alignment, copy feedback, marker-setting helper contrast, slider naming, unique tab relationships and menu focus return were checked. When GPS is denied and no previous fix exists, Newest remains selected. A successful retry enables Nearby. Previously known coordinates can still be used with a warning.
- **Ideas and saved items.** Navigation ignores late responses. A failed photo or preview offers recovery while keeping the rest of the idea available. A short tray announces Close details when activating the handle will close it. Long content retains its expand and map actions. Broken saved dates, empty search results after removal, Undo and page focus are covered by targeted regressions.
- **Create an idea.** Tested Locate, file selection, captions, edits, minimum words, author validation, duplicate clicks, retry, quota exhaustion and reload. At 820 × 1180, returning from Describe used to move a pin from latitude 32.780000 to 32.771350. Back now restores the selected point. Opening New from Browse deliberately restarts at Locate with retained content. Refresh within the wizard retains the step.
- **Community tools.** Checked representatives, contact sheet layout, recommendations, saved actions and Streetmix. Broken preview images keep their outbound link. Local scenarios include stale or uncertain requests. No messages were sent and no designs were published.
- **Presentation.** Exercised TV, remote and audience entry, pairing, synchronized navigation, reconnect and failed End recovery. A map that never settles no longer locks the idea switch. Failed End keeps the session available for retry. The audience view keeps the title and controls separate on short and narrow screens.
- **Gallery.** The main diagram renders independently of 19 additional examples. A renderer change cancels earlier queued frames. Custom coordinates, download, comparison links, reset, cancellation and keeping the previous preview after a provider failure were checked.

## Decisions and remaining risks

1. **Investigate staging App Check first.** Check a normal desktop profile with site data enabled and confirm one end-to-end staging submission before release. Staging has not been updated by this audit.
2. **Review the remaining accessibility tradeoffs.** Existing page zoom restrictions still trigger the axe viewport finding. Tests with 200% CSS text do not establish browser zoom or screen-reader compliance. The existing ActionCard accessible-name mismatch and hidden ActionRow contrast at 50% opacity remain advisory failures under the [documented design decisions](storybook.md#current-validation-evidence). The 12-pixel tray grip is a small target. Review increasing its hit area without covering toolbar controls.
3. **Confirm three interaction or visual decisions.** A pointer can reach a map action behind the dim menu. Opening certain menu destinations in a new tab returns to Browse. The floating List control differs from the approved [white reference](usability-evidence/2026-12-staging/list-expected.png) in the current [yellow version](usability-evidence/2026-12-staging/list-actual.png). These remain unchanged. No visual baselines were updated. Visual review is pending.
4. **Finish on real hardware.** Check iOS Safari and Android Chrome with VoiceOver and TalkBack, camera input, native location and speech permission dialogs, the on-screen keyboard, collapsing browser chrome, installed app updates and field connectivity. The automated profiles exercise browser engines and viewports. They cannot reproduce every OS interaction.

The [findings ledger](usability-findings.json) preserves intentional behavior and lists tests for each item. A “fixed” entry describes the local source tree. It does not imply that a fix is live.

## Test evidence

The [per-profile scan summary](usability-evidence/2026-12-staging/capture-summary.json) covers 36 [catalog states](../tests/ux/catalog.js) in ten profile and theme combinations. Portrait Pixel 5 at 393 × 727, iPhone 13 at 390 × 664, narrow WebKit at 320 × 568, landscape WebKit at 750 × 342 and desktop Chromium at 1280 × 720 each ran in light and dark. Individual checks also resized to 568 × 240, 568 × 320, 640 × 360, 820 × 1180 and 1280 × 800. The 360 captures were collected during the audit and include targeted reruns. They are not all from one build.

**How to read the scans.** The latest capture per state and profile had one recurring automated violation, the deferred viewport zoom restriction. Earlier violations for tab relationships, marker-setting contrast and partially obscured targets were absent after the fixes. The final checks included opening Review and restoring a saved draft, since the entry animation could hide a control differently on reload. Axe marked contrast as incomplete in 264 of the 360 captures. That means some foreground and background combinations need human judgment. It does not mean 264 contrast failures.

The layout script found no document overflow or horizontally clipped controls in the latest set. It also flags controls smaller than 44 CSS pixels and controls beneath overlays. These are prompts for manual inspection. For example, the map buttons behind a list and the toolbar behind a photo viewer still count. The [review decisions](usability-findings.json) distinguish those planned overlaps from actionable cases such as the nine-pixel strip behind Review. Neither axe nor the layout script establishes WCAG conformance.

**Contrast spot checks.** New and List were the most common incomplete results. I checked seven visible labels in the compiled app on each mobile engine in both themes, using a synthetic list. All 20 solid-background readings agreed with the dominant screenshot pixel within 0.1 contrast ratio units. Eight tab readings involved layered backgrounds. The [28 samples](usability-evidence/2026-12-staging/contrast-samples.json) distinguish computed ratios from pixel estimates.

| Labels at rest | Light | Dark |
| --- | --- | --- |
| New and List | 19.56:1 | 19.56:1 |
| Browse ideas, address and date | 14.59:1 | 10.37:1 |
| Selected Newest tab, estimated | 14.88–15.02:1 | 10.21–10.37:1 |
| Unselected Nearby tab, estimated | 5.33:1 | 16.29:1 |

The estimates use the most frequent background pixel within each label. They do not establish the lowest contrast on a gradient or when a control is pressed, focused or disabled.

**Separate component findings.** A final 62-case check covered the four updated screens and components plus ActionCard and ActionRow. It passed 52 cases and reproduced ten existing accessibility failures. The four ActionCard examples failed in each theme because the visible “Save” and “Saved” labels are missing from the accessible names “Add to My actions” and “Remove from My actions.” The hidden ActionRow example measured 3.31:1 in light mode and 4.12:1 in dark mode against the test's 4.5:1 threshold. These states are outside the 36-state scan catalog. The existing tests are still enabled. The default Idea story also logged a ResizeObserver notification warning in each theme. The interaction passed, but the warning merits investigation if the panel flickers on a device.

The first broad run was interrupted when parallel browser work exceeded timeouts. The smaller 60-case catalog run initially passed 54 cases. Four audience tests used outdated locators or navigation assumptions and two WebKit saved-list screenshot attempts timed out. All six passed on targeted reruns. A later Windows file lock interrupted two iPhone scans. The UX server now ignores Storybook output and both checks passed on retry. The audit used separate ports, longer timeouts and fewer workers. Application assertions and external-write blocking stayed in place. The full Playwright suite was not run to completion.

| Verification | Evidence |
| --- | --- |
| Production submission | All 14 [browser scenarios](../tests/submission-build.mjs) passed. Each engine exercised manual entry from a blank browser with Maps blocked, GPS denied and both providers unavailable, a damaged second attachment, two 503 responses with a user photo, primary failure, stalled primary, both providers and summary stalled, and lost confirmation. The test verifies the dispatched bytes, file type and sequence, payload, number of POSTs, receipt and draft state. |
| Browser recovery | 48 focused recovery cases passed across both mobile engines and themes. Another 14 passed for GPS, search, cached results, motion and pin positioning. The final four mixed-photo and storage checks passed. These sets overlap. [Map checks](../tests/ux/map-recovery.spec.js) and [wizard checks](../tests/ux/submit-recovery.spec.js) contain the assertions. |
| Further device checks | The 18-case Android follow-up passed, including saved actions, keyboard controls, late responses and Streetmix recovery. The eight mobile audience and detail-handle checks passed in both themes. All five compact and dark WebKit submission reruns passed their journey assertions. Their axe reports were also reviewed separately. |
| Integration | 50 of 53 initial desktop checks passed. All three failures passed after targeted corrections and reruns. [Development and production test ownership](test-maintenance.md#submission-test-ownership) explains why the SVG assertions run on a compiled app. The [seven-case diagram and summary rerun](../tests/customDiagram.spec.js) passed. |
| Browserless tests | 106 focused unit tests passed for submission, mapping, speech and presentation behavior. A final repeat of the 61 photo, preview and live-location tests passed. All 61 Vue sources compiled. |
| Test safeguards | All four [guardrails](../tests/ux/guardrails.spec.js) passed in both Android themes. They check bundled icons, detection of deliberately broken layout and accessibility, detection of a damaged saved draft, and interception of application and external writes in local fixture tests. |
| Offline | The [production service-worker check](../tests/pwa.node.mjs) passed. Four missing optional assets and one HTML fallback did not prevent offline app startup. The offline manual pin screen remained available. Reconnecting populated the gallery cache and the offline gallery opened. |
| CI and staging | All 26 staging, release and test-selection checks passed. The three new suite mappings ensure 118 deterministic UX cases are selected exactly once per profile, or 472 across the four routine profiles. The expanded ten-profile discovery check covers 1,180 cases. Discovery counts do not measure execution. |
| Component inventory | The [coverage ledger](storybook-coverage.json) matched 61 Vue sources, 47 retained components and 225 stories. The initial full light and dark interaction run had 439 passes, ten known advisory failures and one diagram timeout. All 42 focused reruns across Tray, Idea, Submit and Diagram passed, including the timed-out case. All 161 visual entries remain pending review (`visual-review-pending`). |

The compiled app build passed with a bundle-size warning. The entry JavaScript was about 749 kB before compression and 238 kB gzipped. The service worker precached 51 files totaling about 2.2 MiB. Measure first interaction on a low-end phone before deciding which dependencies to split further. Storybook's documentation generator hit its 120-second limit twice while browser tests ran. Running the normal catalog build alone succeeded, as did the built-index check.

### Component review links

Run `npm run storybook` from the repository to review [Create idea without a map](http://localhost:6006/?path=/story/screens-create-idea--locate-without-map), [Review](http://localhost:6006/?path=/story/screens-create-idea--review), [idea retry](http://localhost:6006/?path=/story/screens-idea--retry-after-outage), [cached recommendations](http://localhost:6006/?path=/story/components-recommendations-recommendedactions--cached-during-outage), [saved idea Undo](http://localhost:6006/?path=/story/screens-saved-ideas--undo-removal), [saved action Undo](http://localhost:6006/?path=/story/screens-my-actions--undo-removal), [search](http://localhost:6006/?path=/story/components-forms-addressbar--searching), [audience](http://localhost:6006/?path=/story/screens-presentation-audience--connected-viewer), and [diagram gallery](http://localhost:6006/?path=/story/screens-location-diagram--default). The [before](usability-evidence/2026-12-staging/search-spacing-before.png) and [after](usability-evidence/2026-12-staging/search-spacing-after.png) screenshots show the corrected mobile search spacing.

### Reproduce locally

Use the [normal project setup](../README.md) and [hosted smoke instructions](usability-audit.md#staging-checks). The audit used a prepared Node 24 and Playwright runtime on Windows because Docker was unavailable. For local production tests use a non-production API origin, disable live verification keys and keep the interception fixtures enabled.

```sh
npm run test:ux -- --full --workers=2 --timeout=420000 --grep "browse, search, history|submission edits|empty, denied|mobile and desktop idea trays|presentation setup shells|audience view fits"
npm run test:ux -- --workers=1 --timeout=420000 map-recovery.spec.js submit-recovery.spec.js
npm run build
node tests/submission-build.mjs dist
node --test tests/pwa.node.mjs
node --test tests/ci-suites.node.mjs tests/staging.node.mjs tests/releases.node.mjs
npm run storybook:select
node scripts/test-storybook-selected.js
npm run build:storybook
npm run storybook:coverage -- --built
```
