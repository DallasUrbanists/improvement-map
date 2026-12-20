# Storybook ID migration

The catalog now uses the canonical hierarchy under `Foundations`, `Components/<responsibility>/<component>` and `Screens/<screen>`. Old groups are retired rather than kept as duplicate stories. Current IDs below are verified against the built Storybook index; the complete source-to-ID inventory is in [storybook-coverage.json](storybook-coverage.json).

## Consolidated components

| Retired story ID family | Canonical destination |
| --- | --- |
| `buttons-text-button--*` | `components-actions-actionbutton--text`; use `layout=floating` or `layout=tight` |
| `buttons-square-icon-button--*` | `components-actions-actionbutton--square-icon`; use `layout=floating` or `layout=tight` |
| `buttons-big-circle-button--*` | `components-actions-actionbutton--circle-label` |
| `buttons-row-button--*` | `components-actions-actionbutton--menu-row` |
| `bars-toolbar--*` and `bars-tabbar--*` | `components-navigation-toolbar--*`; action and tab modes share one component |
| `bars-header-bar--*` and `bars-row-item--*` | `components-rows-contentrow--*`; presets cover header, symbol, checkbox, row-action and long-content forms |
| `bars-idea-row--*` | `components-rows-ideasummaryrow--*`; app behavior remains in `components-rows-idearow--*` |
| `buttons-new-idea-special-button--*` | `components-actions-newideaaction--*` |
| `screens-submission-detail--*` | `screens-idea--default` and `screens-idea--unavailable` |

Current consolidated titles are Components/Actions/ActionButton, Components/Navigation/Toolbar, Components/Rows/ContentRow, Components/Rows/IdeaSummaryRow and Components/Actions/NewIdeaAction.

## Renamed groups

| Previous ID family | Current ID family |
| --- | --- |
| `containers-accordion--*` | `components-containers-accordion--*` |
| `containers-contained-section--*` | `components-containers-containedsection--*` |
| `containers-drawer--*` | `components-overlays-drawer--*` |
| `containers-floating-modal--*` | `components-overlays-floatingmodal--*` |
| `containers-tab-navigation--*` | `components-navigation-tabnavigation--*` |
| `containers-tray--*` | `components-containers-tray--*` |
| `forms-address-bar--*` | `components-forms-addressbar--*` |
| `forms-text-input--*` | `components-forms-textinput--*` |
| `forms-text-with-inline-button--*` | `components-forms-textwithinlinebutton--*` |
| `menus-browse-list--*` | `components-rows-browselist--*` |
| `embeddables-google-map--*` | `components-maps-googlemap--*` |
| `menus-app-menu--*` | `components-navigation-appmenu--*` |
| `bars-action-row--recommended` | `components-recommendations-actionrow--playground` |
| `bars-action-row--*` | `components-recommendations-actionrow--*` |
| `bars-menu-item--plain` | `components-rows-menuitem--playground` |
| `bars-menu-item--*` | `components-rows-menuitem--*`; retired cosmetic combinations are available through the controls and functional presets |
| `buttons-pill-text--neutral`, `--primary`, `--secondary` | `components-actions-pilltext--sizes`, with the variant control |
| `buttons-pill-text--clickable`, `--selectable` | `components-actions-pilltext--clickable` / `--selected`, with dedicated interaction stories |
| `bars-toast-notification--*` | `components-feedback-toastnotification--*` |

Export names that no longer correspond one-to-one to supported behavior are retired and represented by the consolidated preset stories. Use the current index as the source for active IDs rather than recreating retired combinations.

## Removed sources and screen routes

| Retired source/group | Disposition |
| --- | --- |
| `PhotoGrid`, `LocationSummary`, `LocationMapPreview` | Confirmed unused production components removed after reference checks. |
| `MapSearchOverlay` | Inlined in MapWorkspace; no standalone story remains. |
| `IdeaRowContent.vue` | Renamed to IdeaSummaryRow; current direct story replaces the old group. |
| `SubmissionDetailView.vue` | Renamed to IdeaView; the public `/suggestion/:id` route is unchanged. |
| `SubmissionDetailView.accordions.reference.vue` | Unused temporary fragment deleted at the user's direction. |

The representative screen stories are Screens/Browse, Screens/Create Idea, Screens/Idea, Screens/Presentation/TV, Screens/Presentation/Remote and Screens/Presentation/Audience. The Remote route children share the production Remote shell harness. Saved Ideas, My Actions and Location Diagram also have screen entries.

Browser and UX specs now select the canonical component and story names. The [audit](usability-audit-2026-12-20.md) records pending visual review. No screenshot has been promoted to an approved baseline.
