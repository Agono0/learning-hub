/**
 * Message keys owned by the automation usage lane (AUE-009 rules 4 to 9, ACL-001, spec 14.5).
 *
 * The run banner itself (`automation.quota.banner`, `automation.quota.bannerReset`) belongs to the
 * `aue-quota` lane and is not repeated here. Nothing below says a rule was paused or went wrong: a
 * dropped run is per run, the rule stays on, and the copy says so (rule 7).
 */
export const en: Record<string, string> = {
  'automation.usage.line':
    '{used} of {limit, plural, one {# automation run} other {# automation runs}} used this month.',
  'automation.usage.lineUnlimited':
    '{used, plural, one {# automation run} other {# automation runs}} this month. This plan does not cap runs.',
  'automation.usage.reset': 'Automation runs start again on {date}.',
  'automation.usage.dropped':
    '{n, plural, one {# run was held back this month} other {# runs were held back this month}} by the limit. The rules are still on.',
  'automation.usage.droppedLast': 'Most recent: {rule} on {when}.',
  'automation.usage.unreadable':
    'The plan limit for automation runs could not be read, so runs are held back. No rule was switched off.',
  'automation.usage.error': 'Automation usage could not be loaded.',
  'automation.usage.perRule': '{n, plural, one {# run this month} other {# runs this month}}',
  'automation.usage.enabledCount':
    '{count} of {cap, plural, one {# automation is} other {# automations are}} on.',
  'automation.usage.enabledUncapped':
    '{count, plural, one {# automation is} other {# automations are}} on. This plan does not cap them.',
  'automation.usage.enableRefused':
    '{count} of {cap, plural, one {# automation is} other {# automations are}} on. Turn one off to switch this one on.',
  'automation.usage.enableUnreadable':
    'The plan limit for automations could not be read, so this rule was not switched on.',
}
