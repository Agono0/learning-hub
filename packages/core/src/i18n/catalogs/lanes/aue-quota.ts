/**
 * Message keys owned by the automation quota lane (AUE-009 rules 5 to 7, spec 14.5).
 *
 * The quota banner names the number and the reset date as two separate keys, so a translator can
 * put the number and the date where their own sentence needs them and the Arabic copy does not have
 * to follow English word order. Neither sentence says the rule is paused or that something went
 * wrong: a drop is per run, the rule stays enabled and nothing is switched off (rule 7).
 */
export const en: Record<string, string> = {
  'automation.quota.banner':
    'This workspace has used all {limit, plural, one {# automation run} other {# automation runs}} for this month.',
  'automation.quota.bannerReset': 'Automation runs start again on {date}.',
}
