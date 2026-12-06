/** Registers the lanes the sibling manifest names, so these routes paint them instead of the raw key. */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l2_pages_collab } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'
import { en as en_l2_pages_graph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'

registerLaneCatalogs({
  'l2-pages-collab': en_l2_pages_collab,
  'l2-pages-graph': en_l2_pages_graph,
})
