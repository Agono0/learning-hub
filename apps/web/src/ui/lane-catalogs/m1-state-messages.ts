/**
 * Static English catalog for the `m1-state-messages` lane, registered before this surface renders.
 *
 * One lane per module so a component carries the words it paints and no others: this is the lane
 * that holds `common.copy.failed`, the sentence every copy control shows when the device refused
 * the write and the selection fallback could not land either.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_m1_state_messages } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'

registerLaneCatalogs({ 'm1-state-messages': en_m1_state_messages })
