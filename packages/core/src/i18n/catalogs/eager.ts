/**
 * Registers every catalog up front, for the two places that need them synchronously: the API layer,
 * where an Arabic response must not come back English, and the test suite, which reads `CATALOGS`
 * as a whole map.
 *
 * Never import this from browser code. It pulls every locale back into the client graph, which is
 * exactly the 1,745 KB per route that the locale split removes.
 */
import { ar } from './ar'
import { registerCatalog } from './registry'

registerCatalog('ar', ar)
