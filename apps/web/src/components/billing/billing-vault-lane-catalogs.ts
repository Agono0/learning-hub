/**
 * The vault lane for the one billing file that paints a word from it.
 *
 * `billing-lane-catalogs` is imported by every billing component, so registering `l5-security-vault`
 * (a 42 KB lane) there put the whole lane on every route that mounts a billing notice - `/notes`
 * included, through `CardMinerSheet` -> `PlanLimitNotice`, for a key it never renders. Only
 * `SubscriptionSection` calls a vault key (`stepup.unavailable`), so only it imports this module and
 * only its routes pay the lane. The manifest still names `l5-security-vault` for the surface, and
 * `apps/web/tests/surface-lane-manifests.test.ts` merges a directory's registrations to check it.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'

registerLaneCatalogs({
  'l5-security-vault': en_l5_security_vault,
})
