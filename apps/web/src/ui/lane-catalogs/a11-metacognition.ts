/**
 * The `a11-metacognition` lane, registered in this surface's own module graph.
 *
 * `MetacognitiveCalibrationCard` renders its guidance sentence from this lane (#3351), and the card
 * lives here rather than in the metacognition components, so the lane has to be registered where the
 * card is imported or the key resolves to nothing on `/review`.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_a11_metacognition } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'

registerLaneCatalogs({ 'a11-metacognition': en_a11_metacognition })
