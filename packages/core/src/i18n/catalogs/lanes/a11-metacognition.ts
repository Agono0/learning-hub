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
  'mtc.realData.sample': 'Based on {count} reviews.',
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
}
