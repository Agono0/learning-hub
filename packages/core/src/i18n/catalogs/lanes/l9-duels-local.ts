/**
 * Message keys owned by the 1v1 duels panel on /games. Add this lane's keys here, in both locales,
 * and nowhere else: no other lane edits this file, so parallel PRs never conflict on the catalog.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'duels.local.only':
    'This duel stays on this device: nothing is recorded and your rating does not change.',
  'duels.practice.intro':
    'A practice duel against a bot: {rounds, plural, one {# round} other {# rounds}}. A correct answer earns {points, plural, one {# point} other {# points}}; speed does not change the score.',
  'duels.history.emptyTitle': 'No recorded duels',
  'duels.history.emptyBody':
    'Practice duels against the bot are not recorded, so they never appear here.',
  'duels.not.recorded':
    'A duel is not recorded: this build cannot prove who played it, so nothing is saved.',
}
