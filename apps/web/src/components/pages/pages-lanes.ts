/**
 * Lane manifest for the pages surface: the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`,
 * `packages/core/src/i18n/catalogs/registry.ts`) instead of the whole English catalog. This surface
 * is the page builder panels, with its designer, blocks and editor-menu subdirectories, and the list below is
 * derived from its files rather than guessed: every `t('k')` they call resolves through one of
 * these lanes, through the eager core the shell paints with (`EAGER_LANE_TAGS`), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key.
 *
 * `npm run check:surface-lanes` fails a call site whose key is in a lane this list does not name.
 * `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction: a lane named here that
 * no file under this directory uses is a lane the surface pays for and never paints.
 */
export const COMPONENT_PAGES_LANES = [
  'a3-pages-workspace',
  'a4-external-links',
  'a4-heading-anchors',
  'a4-link-relations',
  'a4-links-mentions',
  'c3-page-canvas',
  'editor-prefs-S6-C',
  'failure-what',
  'history-company-S6-X',
  'l1-editor-databases',
  'l11-share-reader',
  'l11b-print',
  'l11b-publish',
  'l1c-editor-ui',
  'l2-pages-collab',
  'l2-pages-graph',
  'l3-designer-settings',
  'l3p-page-designer-blocks',
  'l4c-collab',
  'l4d-p10-collab',
  'l5-security-vault',
  'l6-learning-capture',
  'l7-forms-export',
  'm1-state-messages',
  'p2-page-building',
  'p4-page-trash',
  'relation-edges-S6-X',
  'relations-S6-X',
  's4-english-leftovers',
  's6aj-home-links',
  's6am-surgery-prefs',
  's6d-page-shell',
] as const
