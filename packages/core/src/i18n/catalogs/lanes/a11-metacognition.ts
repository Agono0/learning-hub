/**
 * Message keys owned by lane A11 (metacognition and self-regulation studios, specs 33, 36, 38, 41, 46).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'journalPrivacy.heading': 'Journal privacy',
  'journalPrivacy.intro':
    'Journal entries are left out of search, the on-device index and MCP search unless you turn this on.',
  'journalPrivacy.toggle.label': 'Let journal entries appear in search',
  'journalPrivacy.toggle.description':
    'Covers global search, related-content suggestions and the MCP journal search. Off by default.',
  'journalPrivacy.loading': 'Loading journal privacy',
  'journalPrivacy.error':
    'Could not load or save the journal privacy setting. Nothing was changed.',
  'journalPrivacy.notice.text':
    'Journal entries no longer appear in search unless you turn that on in Settings, Privacy.',
  'journalPrivacy.notice.link': 'Open the setting',
  'journalPrivacy.notice.dismiss': 'Got it',
  'mtc.realData.tab': 'Your data',
  'mtc.realData.heading': 'Your calibration, from your own reviews',
  'mtc.realData.loading': 'Loading your calibration',
  'mtc.realData.error': 'Could not load your calibration. The demo session still works.',
  'mtc.realData.empty.title': 'No reviews yet',
  'mtc.realData.empty.body':
    'Finish a few reviews and your real calibration appears here. Until then this page shows the demo session only.',
  'mtc.realData.mci': 'Metacognitive calibration index',
  'mtc.realData.overconfidence': 'Overconfidence bias',
  'mtc.realData.resolution': 'Resolution (gamma)',
  'mtc.realData.sample':
    'Based on {count, plural, zero {no reviews} one {# review} two {# reviews} few {# reviews} many {# reviews} other {# reviews}}.',
  'mtc.realData.drills.title': 'Drill your confident misses',
  'mtc.realData.drills.empty': 'No confident misses right now. That is a good sign.',
  'mtc.realData.drills.body': 'A card you missed while confident is the one worth retesting first.',
  'mtc.realData.status.expertly_calibrated': 'Well calibrated',
  'mtc.realData.status.mild_overconfidence': 'Mildly overconfident',
  'mtc.realData.status.underconfident_impostor': 'Underconfident',
  'mtc.realData.status.severe_fluency_illusion': 'Fluency illusion',
  'mtc.realData.status.uncalibrated_guessing': 'Uncalibrated guessing',
  'mtc.realData.status.no_evidence': 'No evidence yet',
  'mtc.calib.guidance.empty':
    'No judgment trials recorded yet. Practice cards to measure calibration.',
  'mtc.calib.guidance.aligned':
    'Your confidence ratings align closely with empirical recall. Memory models are well calibrated.',
  'mtc.calib.guidance.fluency-illusion':
    'Significant fluency illusion detected (Koriat & Bjork 2005). Familiarity is being mistaken for mastery. Escalating to free-recall and proof steps to pierce familiarity bias.',
  'mtc.calib.guidance.mild-overconfidence':
    'Mild overconfidence. You recall slightly less than predicted. Introducing cloze and active production drills.',
  'mtc.calib.guidance.underconfident':
    'Underconfidence bias detected. You possess stronger retention than your subjective confidence reflects. Reinforcing with immediate positive confirmation.',
  'mtc.calib.title': 'Metacognitive calibration studio',
  'mtc.calib.subtitle':
    'Koriat & Bjork (2005) · {count, plural, one {# judgment of learning evaluated} other {# judgments of learning evaluated}}',
  'mtc.calib.subtitle.deck': 'in {deck}',
  'mtc.calib.reset': 'Reset cohort',
  'mtc.calib.status.expertly_calibrated': 'Expert calibration',
  'mtc.calib.status.mild_overconfidence': 'Mild overconfidence',
  'mtc.calib.status.fluency_illusion': 'Fluency illusion (Dunning-Kruger)',
  'mtc.calib.status.underconfident': 'Underconfidence bias',
  'mtc.calib.brier.label': 'Brier score',
  'mtc.calib.brier.scale': 'Lower is better',
  'mtc.calib.brier.good': 'Superior accuracy',
  'mtc.calib.brier.drift': 'Calibration drift',
  'mtc.calib.bias.label': 'Introspection bias',
  'mtc.calib.bias.over': 'Overconfident',
  'mtc.calib.bias.under': 'Underconfident',
  'mtc.calib.bias.aligned': 'Well calibrated',
  'mtc.calib.confidence.label': 'Mean JOL estimate',
  'mtc.calib.confidence.note': 'Predicted retention',
  'mtc.calib.recall.label': 'Empirical recall',
  'mtc.calib.recall.note': 'Actual score',
  'mtc.calib.chart.title': 'Calibration curve (confidence vs. recall)',
  'mtc.calib.chart.ideal': 'The dashed diagonal is perfect calibration',
  'mtc.calib.chart.overconfident': 'Overconfident (fluency illusion)',
  'mtc.calib.chart.underconfident': 'Underconfident (hidden mastery)',
  'mtc.calib.chart.x': 'X: predicted confidence (JOL)',
  'mtc.calib.chart.y': 'Y: actual recall accuracy',
  'mtc.calib.protocol.title': 'Desirable difficulty protocol',
  'mtc.calib.protocol.mode': 'Recommended mode: {mode}',
  'mtc.calib.mode.maintain_standard_spacing': 'Keep the standard spacing',
  'mtc.calib.mode.escalate_to_free_production': 'Escalate to free production',
  'mtc.calib.mode.support_with_cues': 'Support with cues',
  'mtc.calib.drill.title': 'Live calibration check',
  'mtc.calib.drill.card': 'Card {number}',
  'mtc.calib.drill.confidence': 'Pre-recall confidence (JOL)',
  'mtc.calib.drill.scale.low': 'Guess',
  'mtc.calib.drill.scale.high': 'Certain',
  'mtc.calib.drill.reveal': 'Reveal the answer and calibrate',
  'mtc.calib.drill.grade': 'How did you perform?',
  'mtc.calib.drill.missed': 'Missed',
  'mtc.calib.drill.recalled': 'Recalled',
  'a11.calibration.live.aria': 'Calibration from your review log',
  'metacog.live.title': 'From your review log',
  'metacog.live.reloadLabel': 'Reload the calibration profile',
  'metacog.live.reload': 'Reload',
  'metacog.live.loading': 'Reading your review log…',
  'metacog.live.notEnough': 'Not enough data yet: no calibration score is shown.',
  'metacog.live.sampleFloor':
    '{sampleSize} of {floor, plural, one {# review} other {# reviews}} with a confidence rating. Rate your confidence on a few more reviews and the profile appears here.',
  'metacog.live.metric.index': 'Calibration index',
  'metacog.live.metric.brier': 'Brier',
  'metacog.live.metric.gamma': 'Gamma',
  'metacog.live.metric.bias': 'Bias',
  'metacog.live.sampleLine':
    '{count, plural, one {# review} other {# reviews}} · accuracy {accuracy} · confidence {confidence}',
  'metacog.live.drillsWaiting':
    '{count, plural, one {# confident miss waiting for a correction drill} other {# confident misses waiting for a correction drill}}',
  'metacog.live.status.noEvidence': 'Not enough evidence yet',
  'metacog.live.status.expertlyCalibrated': 'Expertly calibrated',
  'metacog.live.status.mildOverconfidence': 'Mild overconfidence',
  'metacog.live.status.severeFluencyIllusion': 'Severe fluency illusion',
  'metacog.live.status.underconfident': 'Underconfident (impostor bias)',
  'metacog.live.status.uncalibrated': 'Uncalibrated guessing',
}

