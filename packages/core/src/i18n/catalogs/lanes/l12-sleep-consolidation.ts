/**
 * Message keys owned by the sleep-consolidation panel (TonightConsolidationPanel on /sleep-tmr).
 * The panel's own copy lives here, in both locales, and nowhere else: labels, aria names, the empty
 * states, the two failure callouts and the unit words its numbers are read with. Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * The numbers themselves are the model's output and stay in the component, so no value here carries
 * a placeholder: nothing in this lane is counted, and no value needs a plural block.
 */
export const en: Record<string, string> = {
  'l12.sleep.title':
    'Tonight\'s consolidation plan',
  'l12.sleep.build':
    'Build plan',
  'l12.sleep.build.again':
    'Try again',
  'l12.sleep.field.bedtime':
    'Bedtime',
  'l12.sleep.field.wake':
    'Wake',
  'l12.sleep.field.chronotype':
    'Chronotype (owl to lark)',
  'l12.sleep.field.chronotype.aria':
    'Chronotype',
  'l12.sleep.field.debt':
    'Sleep debt (hours)',
  'l12.sleep.field.debt.aria':
    'Sleep debt hours',
  'l12.sleep.field.acoustic':
    'Acoustic ceiling',
  'l12.sleep.field.acoustic.limit':
    'arousal limit',
  'l12.sleep.field.acoustic.aria':
    'Maximum acoustic dBa',
  'l12.sleep.error.title':
    'Could not build the plan',
  'l12.sleep.loading':
    'Building the plan…',
  'l12.sleep.empty.title':
    'No plan built yet',
  'l12.sleep.empty.body':
    'Set your sleep window above and press “Build plan” — the model fits a hypnogram, finds your slow-wave blocks, and schedules your most fragile cards into them.',
  'l12.sleep.ceiling.title':
    'Acoustic ceiling exceeded',
  'l12.sleep.cues.empty.title':
    'Nothing to schedule',
  'l12.sleep.cues.empty.body':
    'No review-state cards available yet — review cards today and they will be ranked into tonight\'s plan by fragility.',
  'l12.sleep.assumptions':
    'Model assumptions',
  'l12.sleep.stats.cycles':
    'cycles',
  'l12.sleep.stats.window':
    'window',
  'l12.sleep.stats.cues':
    'cues',
  'l12.sleep.stats.meanBoost':
    'mean predicted boost',
  'l12.sleep.stats.didntFit':
    'cards didn\'t fit the slow-wave windows',
  'l12.sleep.cue.cycle':
    'cycle',
  'l12.sleep.cue.weight':
    'Δ weight',
  'l12.sleep.cue.hz':
    'Hz',
  'l12.sleep.cue.card':
    'card',
  'l12.sleep.hypnogram.aria':
    'Model hypnogram:',
  'l12.sleep.hypnogram.segments':
    'stage segments',
  'l12.sleep.hypnogram.cycle':
    'Cycle',
}
