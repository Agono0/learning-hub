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
    'Working memory capacity saturated; consider a 5-minute restorative interval.',
  'ui.kit.cognitive-load.germane': 'Germane Load',
  'ui.kit.cognitive-load.intrinsic': 'Intrinsic Load',
  'ui.kit.cognitive-load.extraneous': 'Extraneous Load',
  'ui.kit.cognitive-load.germane-short': 'Germane',
  'ui.kit.cognitive-load.intrinsic-short': 'Intrinsic',
  'ui.kit.cognitive-load.extraneous-short': 'Extraneous',
  'ui.kit.cognitive-load.advisory': 'Advisory:',

  'ui.kit.radar.title': 'Metacognitive Calibration',
  'ui.kit.radar.subtitle': 'Koriat & Bjork fluency illusion index · {n} trials analyzed',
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

  'ui.kit.calibration-card.title': 'Metacognitive Calibration Studio',
  'ui.kit.calibration-card.subtitle': 'Koriat & Bjork (2005) · {n} Judgments of Learning evaluated',
  'ui.kit.calibration-card.subtitle-deck':
    'Koriat & Bjork (2005) · {n} Judgments of Learning evaluated in {deck}',
  'ui.kit.calibration-card.reset': 'Reset Cohort',
  'ui.kit.calibration-card.brier': 'Brier Score',
  'ui.kit.calibration-card.brier-perfect': '0.0 = Perfect',
  'ui.kit.calibration-card.brier-superior': 'Superior accuracy',
  'ui.kit.calibration-card.brier-drift': 'Calibration drift',
  'ui.kit.calibration-card.bias': 'Introspection Bias',
  'ui.kit.calibration-card.overconfident': 'Overconfident',
  'ui.kit.calibration-card.underconfident': 'Underconfident',
  'ui.kit.calibration-card.well-calibrated': 'Well calibrated',
  'ui.kit.calibration-card.mean-jol': 'Mean JOL Estimate',
  'ui.kit.calibration-card.predicted-retention': 'Predicted retention',
  'ui.kit.calibration-card.empirical-recall': 'Empirical Recall',
  'ui.kit.calibration-card.actual-score': 'Actual score',
  'ui.kit.calibration-card.curve': 'Calibration Curve (Confidence vs. Recall)',
  'ui.kit.calibration-card.curve-ideal': 'Ideal = 45° Dashed Line',
  'ui.kit.calibration-card.curve-over': 'Overconfident (Fluency Illusion)',
  'ui.kit.calibration-card.curve-under': 'Underconfident (Hidden Mastery)',
  'ui.kit.calibration-card.axis-x': 'X: Predicted Confidence (JOL)',
  'ui.kit.calibration-card.axis-y': 'Y: Actual Recall Accuracy',
  'ui.kit.calibration-card.protocol': 'Desirable Difficulty Protocol',
  'ui.kit.calibration-card.recommended-mode': 'Recommended Mode:',
  'ui.kit.calibration-card.mode-escalate': 'Escalate to Free Production',
  'ui.kit.calibration-card.mode-maintain': 'Maintain Standard Spacing',
  'ui.kit.calibration-card.mode-cue': 'Support with Cues',
  'ui.kit.calibration-card.drill': 'Live Calibration Check',
  'ui.kit.calibration-card.drill-card': 'Card #{n}',
  'ui.kit.calibration-card.pre-recall': 'Pre-Recall Confidence (JOL):',
  'ui.kit.calibration-card.scale-guess': '0% Guess',
  'ui.kit.calibration-card.scale-probable': '50% Probable',
  'ui.kit.calibration-card.scale-certain': '100% Certain',
  'ui.kit.calibration-card.reveal': 'Reveal Canon Answer & Calibrate',
  'ui.kit.calibration-card.rate': 'How did you perform?',
  'ui.kit.calibration-card.missed': 'Missed (0)',
  'ui.kit.calibration-card.recalled': 'Recalled (1)',
  'ui.kit.calibration-card.status-expert': 'Expert Calibration',
  'ui.kit.calibration-card.status-mild-over': 'Mild Overconfidence',
  'ui.kit.calibration-card.status-fluency': 'Fluency Illusion (Dunning-Kruger)',
  'ui.kit.calibration-card.status-under': 'Underconfidence Bias',
  'ui.kit.calibration-card.drill-1-concept': 'Bayesian Knowledge Tracing (BKT)',
  'ui.kit.calibration-card.drill-1-prompt':
    'What are the 4 core parameters that govern BKT state transitions?',
  'ui.kit.calibration-card.drill-1-answer':
    'Initial mastery P(L0), Transition P(T), Slip probability P(S), Guess probability P(G).',
  'ui.kit.calibration-card.drill-2-concept': 'Desirable Difficulties (Bjork 2011)',
  'ui.kit.calibration-card.drill-2-prompt':
    'Why does massed practice create a rapid feeling of fluency that degrades in delayed tests?',
  'ui.kit.calibration-card.drill-2-answer':
    'Working memory accessibility is mistaken for long-term storage strength (Koriat-Bjork fluency illusion).',
  'ui.kit.calibration-card.drill-3-concept': 'FSRS Stability Metric',
  'ui.kit.calibration-card.drill-3-prompt':
    'How is FSRS Stability (S) mathematically defined in relation to retrievability (R)?',
  'ui.kit.calibration-card.drill-3-answer':
    'Stability is the interval duration (in days) required for retrievability R to decay from 100% to 90%.',
  'ui.kit.calibration-card.drill-4-concept': 'Generation Effect (Slamecka & Graf)',
  'ui.kit.calibration-card.drill-4-prompt':
    'What primary cognitive mechanism explains why self-generating words yields higher retention than reading?',
  'ui.kit.calibration-card.drill-4-answer':
    'Active semantic cue generation engages deeper levels of processing and idiosyncratic associative networks.',
}
