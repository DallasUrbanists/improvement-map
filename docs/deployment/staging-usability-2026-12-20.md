# Staging rollout and App Check investigation

20 December 2026 · [Staging](https://map-staging-143738155808.web.app/) · [Build identity](https://map-staging-143738155808.web.app/build-info.json) · [Original audit](../usability-audit-2026-12-20.md)

**One approved test submission was saved with a photo during simultaneous simulated map, OpenStreetMap and summary outages.** [Staging idea 4](https://map-staging-143738155808.web.app/suggestion/4) remains available for review. Production was unchanged.

## Acceptance release

| Check | Result |
| --- | --- |
| Firebase Hosting | Site `map-staging-143738155808`, release `e55663`, [commit 62cc2ba](https://github.com/DallasUrbanists/improvement-map/commit/62cc2bae0edb89211af95e80ab1a0edf86cf7af3). The deployed app includes the UI refactor used during the audit. |
| Previous release | Hosting `327c3b`, source `e07eceb288c3c41be3245a40e571b286c2e104ae`. See the [rollback procedure](firebase-staging.md#rollback). The backend did not change during this rollout. |
| Staging backend | [Health endpoint](https://urbanists-cloud-api-staging-kmjlhmx2cq-uc.a.run.app/api/health) identified only `public-improvements-staging`, commit `4c48668619da7dae5caeea0fabe70852cd756305`, revision `urbanists-cloud-api-staging-00009-hil` before and after publication. |
| [Deployment checks](https://github.com/DallasUrbanists/improvement-map/actions/runs/50640407399) | 4 critical browser journeys, 61 unit checks and 26 deployment contracts passed. The app, Storybook, direct routes, noindex and cache headers, assets and backend identity passed. The dependency audit found 17 moderate issues and zero high or critical issues after updating the lockfile and Firebase CLI. |
| [Earlier attempt](https://github.com/DallasUrbanists/improvement-map/actions/runs/50640134854) | The release gate stopped publication before authentication because a test required a dependency removed from Superstatic 12. The corrected test exercises native emulator URL handling and retains all header and routing assertions. |
| Service worker | A Chromium session initially controlled by the old worker moved from `index-vJmK1Ulo.js` to `index-zqxhJuC1.js` after refresh, returned fresh build metadata and opened the updated shell offline. This tests startup only. Saving requires a connection. |

## Regression coverage

The [parallel browser workflow](https://github.com/DallasUrbanists/improvement-map/actions/runs/50640407352) passed all 472 mobile UX cases, 241 unit cases, 28 diagram cases and 6 presentation socket cases. The advisory app job recorded 105 passes, three failures and two passes on retry. Its green workflow status includes advisory results.

The speech test assumed that a fresh CI profile with no Maps key could use a standard map pin. It now loads the shared Maps and marker fixtures. The contact navigation test now dismisses the open contact panel with Escape and verifies focus before switching to Photos. Both cases passed on desktop and mobile Chromium. Photo scrolling and presentation retry checks also passed in isolated reruns. No screenshot baseline or product behavior changed to satisfy these checks.

## Follow-up checks

[Build 973f7d1](https://github.com/DallasUrbanists/improvement-map/actions/runs/50642222515) changed tests and documentation only. Its application bundle was identical to the acceptance build. All deployment checks passed again. A warm client reloaded the staging metadata and opened offline. The [parallel tests](https://github.com/DallasUrbanists/improvement-map/actions/runs/50642222503) passed 241 unit cases and 109 of 110 app cases. The remaining failure was mobile photo alignment when reduced motion interrupted a slide.

On this build, fresh Pixel 5 and iPhone 13 profiles both passed verified list, detail, representatives, Streetmix and recommendation reads. They opened idea 4 from its direct link, decoded the 600 × 360 photo, rotated to 568 × 320, closed the viewer, confirmed focus returned to the thumbnail and reloaded the idea. The first local test configuration blocked the alternate Firebase verification host. The corrected run used the same allowed verification hosts as the verified staging smoke. No app writes were made.

| Profile | Detail | Open photo | Response codes |
| --- | --- | --- | --- |
| Pixel 5, light | [Idea](../usability-evidence/2026-12-staging/rollout-973f7d1/Pixel-5-detail.png) | [Photo](../usability-evidence/2026-12-staging/rollout-973f7d1/Pixel-5-photo.png) | [Results](../usability-evidence/2026-12-staging/rollout-973f7d1/Pixel-5-readback.json) |
| iPhone 13, dark | [Idea](../usability-evidence/2026-12-staging/rollout-973f7d1/iPhone-13-detail.png) | [Photo](../usability-evidence/2026-12-staging/rollout-973f7d1/iPhone-13-photo.png) | [Results](../usability-evidence/2026-12-staging/rollout-973f7d1/iPhone-13-readback.json) |

### Reduced motion during a photo change

The original mobile photo test failed three times in eight local runs. Chromium applied one last animation frame after the slide had returned to the first photo, leaving a gap of up to 22 pixels. Measuring after the next frame reproduced a gap of at least three pixels in 13 of 14 trials. The slider now restores the chosen position if that frame displaced it. A newer navigation cancels the correction. The [test](../../tests/photoViews.spec.js) keeps the same tolerance and checks both the immediate and settled positions.

After the change all 14 measurements, eight repeated mobile checks and 12 focused [PhotoSlider stories in both themes](https://map-staging-143738155808.web.app/storybook/?path=/story/components-media-photoslider--edit-actions) passed locally. Visual review is pending.

## Live acceptance

All three read-only map checks passed. The WebKit iPhone 13 profile used manual coordinates at Dallas City Hall, a generated 600 × 360 test card, a synthetic contact and an explicit test label. The test blocked Maps, returned HTTP 503 for both Overpass providers and simulated a failed summary request. It reloaded the draft before submission. Firebase verification, upload signing, storage and the ideas API were live.

| Step | Observation |
| --- | --- |
| Verification, signing and upload | Each returned HTTP 200. The upload destination matched `urbanists-suggestion-photos-staging-143738155808`. |
| Save | Exactly one POST returned HTTP 201. The [confirmation](../usability-evidence/2026-12-staging/rollout-62cc2ba/accepted.png) explained why the preview was missing. The draft cleared after the receipt. |
| Persistence | A fresh list request found exactly one record with ID 4, matching coordinates and description, and one photo in the staging bucket. [Sanitized results](../usability-evidence/2026-12-staging/rollout-62cc2ba/accept.json). Desktop Edge independently loaded the new list entry, opened its detail page, decoded the full-size image with its caption and refreshed the direct link. No database console inspection or production write was performed. |
| Additional outage tests | [Pixel 5](../usability-evidence/2026-12-staging/rollout-62cc2ba/Pixel-5.json) and [iPhone 13](../usability-evidence/2026-12-staging/rollout-62cc2ba/iPhone-13.json) each sent one correctly formed request to a local interceptor despite Maps being blocked, GPS denial, two failed OSM providers and failed summarization. These runs created no records. |
| Layout | The [568 × 320 review](../usability-evidence/2026-12-staging/rollout-62cc2ba/Desktop-Chrome-compact.png) kept the email field and Submit action visible. Mobile profiles are browser emulations. [Location fallback story](https://map-staging-143738155808.web.app/storybook/?path=/story/screens-create-idea--locate-without-map) and [Review story](https://map-staging-143738155808.web.app/storybook/?path=/story/screens-create-idea--review) remain pending visual approval. |

## App Check 403

Headless desktop Chromium received an explicit attestation failure at the Firebase exchange on both releases. The [unintercepted run](../usability-evidence/2026-12-staging/rollout-62cc2ba/desktop.json) also returned 403 with the normal service worker enabled. No ideas request left the browser. Retry produced the same [verification message](../usability-evidence/2026-12-staging/rollout-62cc2ba/desktop-verification.png). On the submission path, the [draft survived](../usability-evidence/2026-12-staging/rollout-62cc2ba/Desktop-Chrome.json) and the [error offered editing](../usability-evidence/2026-12-staging/rollout-62cc2ba/Desktop-Chrome-result.png).

Fresh Pixel 5 Chromium and iPhone 13 WebKit profiles both received HTTP 200 for App Check, list, representatives, Streetmix and recommended actions. They opened details and returned to the list. Ordinary Windows desktop Edge retrieved live data on both releases. This points to a browser-session or automation-dependent decision. The precise provider score and reason for the headless request are unconfirmed. The Cloud assessment dashboard required fresh account verification.

Firebase showed a registered Enterprise provider, a 0.5 threshold and a one-hour token lifetime. [Firebase documents the threshold](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) and [Google lists possible assessment reasons](https://docs.cloud.google.com/recaptcha/docs/interpret-assessment-website). The installed SDK applies a separate 24-hour in-memory backoff after HTTP 403 or 404. The client now explains the temporary block without promising a quick retry. No enforcement, domain, key, risk threshold or debug setting changed.

Keep the [verified read test](../../tests/ux/live.spec.js) separate from deterministic tests. It classifies unsuccessful exchanges without logging keys or tokens. If ordinary browsers report this problem, compare affected times and hostnames with provider assessments before changing configuration. The [regression tests](../../tests/api-startup.spec.js) check that blocked credentials cannot send an idea or expose raw provider errors.
