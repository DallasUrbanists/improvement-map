# Storybook component catalog

Storybook is the draft catalog for production components and representative screens. The source of truth is each production Vue file and its adjacent CSF story. Stories stay tagged Draft until a maintainer reviews their intended use, interactions, accessibility and appearance.

## Catalog structure

- **Foundations / Design Tokens** — generated colors, typography, spacing, dimensions, borders, radii, shadows, focus, opacity, motion and layering.
- **Components / Actions, Controls, Feedback, Forms, Navigation, Overlays, Containers, Rows, Maps, Media, Sections, Presentation and Recommendations** — direct component entries with controls and named states.
- **Screens / Browse, Create Idea, Idea and Presentation / TV, Remote and Audience** — production views rendered through isolated in-memory fixtures.

Canonical component consolidations:

| Previous components | Canonical component | Story title |
| --- | --- | --- |
| TextButton, SquareIconButton, BigCircleButton, RowButton | ActionButton | Components/Actions/ActionButton |
| Toolbar, Tabbar | Toolbar (`mode=actions` or `mode=tabs`) | Components/Navigation/Toolbar |
| HeaderBar, RowItem | ContentRow | Components/Rows/ContentRow |
| IdeaRowContent | IdeaSummaryRow | Components/Rows/IdeaSummaryRow |
| NewIdeaSpecialButton | NewIdeaAction | Components/Actions/NewIdeaAction |

MapControlButton remains the native map-control primitive. IdeaRow remains the app adapter for formatting and bookmark persistence; IdeaSummaryRow owns stateless idea-row presentation. AnchoredPopover, BookmarkFeedback, LoadingIndicator and ToastNotice own shared presentation only; their parents retain persistence, timing and workflow decisions.

Every retained component has one adjacent direct story file. The current built IDs and state-to-story associations are recorded in [the coverage ledger](storybook-coverage.json); retired and consolidated IDs are listed in [the ID migration record](storybook-id-migration.md).

## Screen and fixture behavior

Stories use the production components and views. `stories/support/appScreen.js` installs memory routes and mounts the real App shell. The other catalog adapters provide deterministic in-memory API, draft/storage, bookmark, recommendation, announcement, Streetmix and presentation-session states.

The Storybook preview resets route state and adapters before every story and applies the selected light or dark theme. The catalog does not require credentials or a running backend. A narrow fetch adapter supplies an empty OSM response for the app's local and built Overpass endpoints while retaining the production Google Maps and neighborhood-label layers. The app build does not import `stories/support` adapters.

Stories cover supported normal, empty, unavailable, error/retry, saved/unsaved, disabled, loading, keyboard dismissal/focus return, photo and presentation states. Creation stories load each saved-draft wizard step through the production refresh-recovery path. Public routes and persisted/API field names remain unchanged.

Dedicated visual previews cover submission pending, failure and success, and
Streetmix pending generation, expired selection and unauthorized replacement.
Their isolated harnesses activate the actual production controls once after the
fixtures are ready; the preview assertions do not mutate the UI. They also work
when Storybook autoplay is disabled and retain their state across the first
Streetmix status poll. Their screenshot candidates still require review.

## Review and accessibility

Component stories render the production component without decorative preview wrappers. Required semantic hosts are kept only where needed, such as the `ul` for idea rows. Fixed and teleported content is reviewed in an isolated viewport. Behavior assertions live with each story's `play` function; the browser suite runs interactions and accessibility checks in light and dark.

The user authorized semantic markup corrections and contrast color fixes. Their screenshot comparisons remain pending maintainer review. On the current build, all 141 visual-tagged stories remain `visual-review-pending`; no baseline was regenerated or approved.

One known axe finding is retained by user direction: ActionCard displays “Save” or “Saved” while preserving the established accessible names “Add to My actions” and “Remove from My actions.” The UX selectors use those names. The finding is not suppressed, so its direct stories continue to fail the matching axe assertion. Staging's RecommendedActions now uses ActionRow; the hidden ActionRow has a separate, documented contrast finding.

## Local commands

`npm run dev` starts the Docker app and mocks, then native Storybook on port
6006. `npm run dev:stop` stops the stack while preserving its data volumes.
`npm run dev:docker` selects the full Docker catalog with the Component tests
widget. Native editing omits automatic play functions and the persistent test
widget; use the separate component-test commands for actual checks. See
[CONTRIBUTING.md](../CONTRIBUTING.md) for setup, ports and the version-checked
widget workaround. The app and catalog both use the project-owned stylesheet
and generated token stylesheet.

Run these commands from the repository root with Node 24.12 or later:

~~~sh
npm run tokens:generate
npm run tokens:check
npm run build
npm run build:storybook
npm run storybook:coverage -- --built
npm run test:storybook
npm run test:storybook:visual
npm run build:pages
npm run test:storybook:pages
node --test tests/design-tokens.node.mjs
node --test tests/storybook-tooling.node.mjs
~~~

`storybook:coverage -- --built` checks the ledger against the current `storybook-static/index.json`, so build the catalog first. `npm run test:storybook` executes story play functions and accessibility checks in both themes. The visual suite uses narrow and desktop Chromium plus targeted WebKit panel cases. `build:pages` builds the app and Storybook, then packages them under `dist/storybook`; Pages checks validate the packaged paths and PWA isolation.

## Current validation evidence

On the earlier `e79420d` base, the ledger accounted for 56/56 Vue sources and
42/42 direct component stories. The interaction/a11y run passed 308/318 cases;
the ten failures were the preserved ActionCard label-content mismatch. Those
results are historical. The current built staging index accounts for 61/61 Vue
sources and 47/47 retained components, with 220 stories. The current full
selected container interaction run passed 430/440 cases across light and dark;
the ten failures are the documented ActionCard and hidden ActionRow findings.
Staging's hidden ActionRow also retains a separately documented contrast failure
under the confirmed 50% whole-row opacity decision. Its checks remain enabled.

See the [usability audit](usability-audit-2026-12-20.md) for test results, coverage gaps and pending visual review. Storybook checks remain advisory. A passing story run or a screenshot candidate never approves a visual baseline.

## Static publishing

`npm run build:pages` produces one app and Storybook artifact from the same checkout. Workbox excludes Storybook assets from app precaching. PR builds are review artifacts; this work does not deploy or approve baselines.
