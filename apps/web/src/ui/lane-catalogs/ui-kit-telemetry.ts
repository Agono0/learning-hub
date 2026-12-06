/**
 * Static English catalog for the `ui-kit-telemetry` lane, registered before this surface renders.
 *
 * One lane per module so a component carries the words it paints and no others. The three
 * telemetry components (CognitiveLoadMeter, MetacognitionRadar, MetacognitiveCalibrationCard) hold
 * 881 lines of copy that no lane carried, so no manifest could name it and no Arabic could reach
 * it; this module is where those words now arrive.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_ui_kit_telemetry } from '@learning-hub/core/i18n/catalogs/lanes/ui-kit-telemetry'

registerLaneCatalogs({ 'ui-kit-telemetry': en_ui_kit_telemetry })
