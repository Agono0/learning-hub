/**
 * Ink region labels as a library-search source (ZNE-003), through `core/search/source-hook`.
 *
 * `collect` is synchronous and cheap, as the hook demands: one indexed read of the live regions and a map.
 * Rows are the owner's own (the ink routes are owner-only), so nothing here returns what the reader could not
 * open. The query never reaches this file.
 */
import * as inkRegionsRepo from '@learning-hub/db/repos/ink-regions'
import {
  REGION_SOURCE_ID,
  REGION_SOURCE_LABEL_KEY,
  regionSourceRows,
} from '@learning-hub/core/zones/index'
import type { ExtraSourceProvider } from '@learning-hub/core/search/source-hook'

export const inkRegionsSourceProvider: ExtraSourceProvider = {
  id: REGION_SOURCE_ID,
  labelKey: REGION_SOURCE_LABEL_KEY,
  collect: () => regionSourceRows(inkRegionsRepo.listAllRegions()),
}
