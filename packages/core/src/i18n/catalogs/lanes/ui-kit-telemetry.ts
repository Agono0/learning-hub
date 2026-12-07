/**
 * Message keys owned by the shared kit's telemetry components under apps/web/src/ui:
 * `CognitiveLoadMeter`, `MetacognitionRadar` and `MetacognitiveCalibrationCard`. Panel titles,
 * metric names, zone and status labels, the guidance sentences each state carries, the drill's
 * seeded prompts and every button, axis and scale word live here. Keys are named for the component
 * that paints them, not for the page that renders it first (all three are painted by /review
 * today). Nothing else moves: numbers, percentages and the SVG geometry stay in the components as
 * data, and the guidance sentence the report itself returns is core's text, not this lane's.
 *
 * Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'ui.kit.cognitive-load.title': 'Cognitive Load Telemetry',
  'ui.kit.cognitive-load.subtitle': 'Sweller working memory capacity index',
  'ui.kit.cognitive-load.total-bandwidth': 'Total Bandwidth',
  'ui.kit.cognitive-load.zone-optimal': 'Optimal Flow Zone',
  'ui.kit.cognitive-load.zone-underload': 'Low Challenge / Underload',
  'ui.kit.cognitive-load.zone-overload': 'Cognitive Overload',
  'ui.kit.cognitive-load.zone-optimal-note':
    'Working memory bandwidth is primed for long-term schema acquisition.',
  'ui.kit.cognitive-load.zone-underload-note':
    'Material lacks sufficient friction; consider escalating drill difficulty.',
  'ui.kit.cognitive-load.zone-overload-note':
    'Working memory capacity saturated; consider a {minutes}-minute restorative interval.',
  'ui.kit.cognitive-load.germane': 'Germane Load',
  'ui.kit.cognitive-load.intrinsic': 'Intrinsic Load',
  'ui.kit.cognitive-load.extraneous': 'Extraneous Load',
  'ui.kit.cognitive-load.germane-short': 'Germane',
  'ui.kit.cognitive-load.intrinsic-short': 'Intrinsic',
  'ui.kit.cognitive-load.extraneous-short': 'Extraneous',
  'ui.kit.cognitive-load.advisory': 'Advisory:',

  'ui.kit.radar.title': 'Metacognitive Calibration',
  'ui.kit.radar.subtitle':
    'Koriat & Bjork fluency illusion index · {n, plural, one {# trial analyzed} other {# trials analyzed}}',
  'ui.kit.radar.calibrated': 'calibrated',
  'ui.kit.radar.brier': 'Brier Score: {value}',
  'ui.kit.radar.confidence-bias': 'Confidence Bias',
  'ui.kit.radar.over': '+{n}% Over',
  'ui.kit.radar.under': '{n}% Under',
  'ui.kit.radar.neutral': 'Neutral',
  'ui.kit.radar.bias-over-note':
    'Over-predicting recall success. High risk of passive recognition.',
  'ui.kit.radar.bias-under-note': 'Under-estimating mastery. You know more than you think.',
  'ui.kit.radar.bias-balanced-note': 'Balanced self-assessment.',
  'ui.kit.radar.difficulty': 'Desirable Difficulty',
  'ui.kit.radar.difficulty-escalate': 'Escalate Production',
  'ui.kit.radar.difficulty-cue': 'Cue Support',
  'ui.kit.radar.difficulty-maintain': 'Maintain Spacing',
  'ui.kit.radar.difficulty-escalate-note':
    'Switching from recognition to free recall to burst familiarity.',
  'ui.kit.radar.difficulty-cue-note':
    'Providing positive retrieval feedback to bolster confidence.',
  'ui.kit.radar.difficulty-maintain-note': 'Optimal friction level.',
  'ui.kit.radar.advisory': 'Metacognitive Advisory:',
  'ui.kit.radar.status-calibrated': 'Calibrated Intuition',
  'ui.kit.radar.status-mild-over': 'Mild Overconfidence',
  'ui.kit.radar.status-fluency': 'Fluency Illusion (Dunning-Kruger)',
  'ui.kit.radar.status-under': 'Underconfidence Bias',
  'ui.kit.radar.status-calibrated-note':
    'Your subjective confidence matches your empirical recall accurately.',
  'ui.kit.radar.status-mild-over-note':
    'Subjective feeling of knowing slightly exceeds retrieval success.',
  'ui.kit.radar.status-fluency-note':
    'Perceptual familiarity is deceiving you into believing material is mastered.',
  'ui.kit.radar.status-under-note':
    'Actual recall is stronger than your self-predicted confidence.',
}
