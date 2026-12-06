/** Registers the lane `public-form-lanes.ts` names, so a public form route paints it instead of the raw key. */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

registerLaneCatalogs({
  'l7-forms-export': en_l7_forms_export,
})
