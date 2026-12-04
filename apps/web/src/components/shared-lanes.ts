/**
 * Lane manifest for the components shared across surfaces: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the loose components directly in `components/`, the ones more than one surface imports, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const SHARED_COMPONENT_LANES = [
  "a11-calibration-panel",
  "a16-capture-quick",
  "a16-privacy-lock",
  "a16-shared-device",
  "a16-support-surface",
  "a17-shell-mobile",
  "a8-vault-keys",
  "c1-capture-intake",
  "c6-platform-server",
  "editor-prefs-S6-C",
  "insights-method",
  "l10a-arena-economy",
  "l10b-inbox-insights",
  "l10c-studios",
  "l11-access-notice",
  "l11b-deck-history",
  "l11b-print",
  "l12-device-discovery",
  "l15-security-settings",
  "l15b-admin-console",
  "l15c-c8-workspace-admin",
  "l18-terms-glossary",
  "l18-terms-glossary-S6-I",
  "l19-vault-shred",
  "l2-pages-graph",
  "l20-billing",
  "l3-designer-settings",
  "l4-sync-collab",
  "l4c-collab",
  "l5-access-overview",
  "l5-security-vault",
  "l5d-invites",
  "l5e-principals",
  "l5s-billing-settle",
  "l5v-billing-tax",
  "l5v-vault-erase",
  "l6-ink-S6-H",
  "l6-learning-capture",
  "l6x-excerpts",
  "l8d-platform",
  "l9-courses-social",
  "l9b-tutor-attendance",
  "l9c-tutor-counter",
  "l9d-tutor-lifecycle",
  "onboarding-tips-S6-G",
  "remedial-panel",
  "s39-settings-states",
  "s4-ar-studios",
  "s4-english-leftovers",
  "s4-s50",
  "s4-system-leftovers",
  "s40-billing-copy",
  "s40-diagnostics-copy",
  "s60-metrics",
  "s6ak-operator-areas",
  "s6e-workspace-rules",
  "s6f-operator-console",
  "s6j-product-areas",
  "s6l-billing-snapshot",
  "t7-ambient-resurface",
  "transport-panel",
  "wiring-S6-AE",
] as const;
