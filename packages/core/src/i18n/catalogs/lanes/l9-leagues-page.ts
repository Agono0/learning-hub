/**
 * Message keys owned by the /leagues page's own chrome: the section headings, the panel labels and
 * the empty states a person reads before any data arrives. Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'leagues.page.digest.title': 'Weekly digest',
  'leagues.page.overview.yourLeagues': 'Your leagues',
  'leagues.page.overview.create': 'Create a league',
  'leagues.page.overview.join': 'Join a league',
  'leagues.page.transfer.title': 'Export / import',
  'leagues.page.standings.friendlyPoints': 'Friendly points (self-reported)',
  'leagues.page.standings.roundControl': 'Round control',
  'leagues.page.profile.thisRound': 'This round',
  'leagues.page.profile.duels': 'Duels',
  'leagues.page.profile.eloTrajectory': 'Elo trajectory',
  'leagues.page.division.standings': 'Standings',
  'leagues.page.division.empty': 'Empty division.',
  'leagues.page.division.roundWinners': 'Round winners',
  'leagues.page.division.movement': 'Movement',
  'leagues.page.headToHead.title': 'Head-to-head',
  'leagues.page.duels.pickLeague': 'Pick a league',
  'leagues.page.duels.pickLeagueBody': 'Duels live inside a league season.',
  'leagues.page.duels.newDuel': 'New duel',
  'leagues.page.duels.playDuel': 'Play a duel',
  'leagues.page.duels.loading': 'Loading duel…',
  'leagues.page.duels.noPrompts': 'This duel has no prompts.',
  'leagues.page.tournaments.pickLeagueBody': 'Tournaments are seeded from league rivals.',
  'leagues.page.tournaments.new': 'New tournament',
  'leagues.page.tournaments.recordResult': 'Record a match result',
  'leagues.page.title': 'Leagues',
  'leagues.page.subtitle': 'Friendly local leagues: climb from bronze to diamond across weekly rounds, answer recall duels, and play the tournament bracket.',
  'leagues.page.practice.title': 'Practice leagues',
  'leagues.page.practice.body': 'Local & friendly play on this device — no ranked effects (Elo stays at baseline) and scores are friendly/self-reported unless synced from real study activity. Verified competition arrives when leagues connect to online accounts.',
  'leagues.page.tabs.label': 'League sections',
  'leagues.page.tabs.overview': 'Overview',
  'leagues.page.tabs.standings': 'Standings',
  'leagues.page.tabs.duels': 'Duels',
  'leagues.page.tabs.tournaments': 'Tournaments',
  'leagues.page.empty.noLeagues': 'No leagues yet',
  'leagues.page.empty.noLeaguesBody': 'Create a season and invite study partners — everyone starts in bronze.',
  'leagues.page.standings.pickLeagueBody': 'Create or select a league on the Overview tab first.',
}
