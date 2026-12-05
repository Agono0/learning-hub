/**
 * `leagues` CLI command — competitive study leagues (lh-leagues/v1):
 * seasonal divisions with promotion/relegation, head-to-head duels and
 * seeded tournaments, over the shared leagues repository (repos/leagues).
 *
 *   leagues list
 *   leagues create <slug> "<title>" [--season-start DATE] [--round-days N]
 *                  [--season-rounds N]
 *                  [--promote N] [--relegate N]
 *   leagues join <slug> <handle>
 *   leagues standings <slug> [--tier bronze|silver|gold|platinum|diamond]
 *   leagues players <slug>
 *   leagues profile <slug> <handle>
 *   leagues points <slug> <handle> [--reviews N | --focus-minutes N]
 *   leagues close-round <slug>
 *   leagues close-due
 *   leagues rounds <slug>
 *   leagues seasons <slug>
 *   leagues duel create <slug> <playerA> <playerB> [--league <slug>]
 *                      --prompt "id::question::ans1|ans2" [--prompt …]
 *   leagues duel answer <slug> <A|B> --answer "promptId::answer::ms" [--answer …]
 *   leagues duel rematch <duelSlug> <newSlug>
 *   leagues duel list [--league <slug>] [--status open|complete]
 *   leagues tournament create <slug> "<title>" <seed1,seed2,…> [--league <slug>]
 *   leagues tournament seed <slug> "<title>" --league <slug> [--size N]
 *   leagues tournament open <slug>
 *   leagues tournament result <slug> <round> <position> <winner> [--duel <id>]
 *   leagues tournament list [--league <slug>] [--status open|complete]
 *   leagues h2h <slug> <handleA> <handleB>
 *   leagues achievements <slug> <handle>
 *   leagues division <slug> <tier>
 *   leagues digest <slug>
 *   leagues schedule <slug>
 *   leagues duel-stats <slug>
 *   leagues export <slug> [--out FILE]
 *   leagues import <file>
 */
import {
  awardLeaguePoints,
  syncLeaguePoints,
  createDuelFromDeck,
  closeDueRounds,
  closeLeagueRound,
  createLeagueDuel,
  createLeagueRow,
  createLeagueTournament,
  exportLeague,
  getLeagueBySlug,
  importLeague,
  buildLeagueDigest,
  leagueDuelStats,
  leagueRoundPreview,
  leagueDivisionDetail,
  leagueHeadToHead,
  listLeagueAchievements,
  syncLeagueAchievements,
  joinLeagueRow,
  leagueChampion,
  leaguePlayerProfile,
  leagueStandings,
  listLeagueDuels,
  listLeaguePlayers,
  listLeagueRounds,
  listLeagueRows,
  listLeagueSeasons,
  listLeagueTournaments,
  openTournamentMatches,
  recordTournamentMatchResult,
  rematchLeagueDuel,
  seedLeagueTournamentFromStandings,
  submitDuelAnswers,
} from '@learning-hub/db/repos/leagues'
import { DIVISION_ORDER, type DivisionTier } from '@learning-hub/core/leagues/engine'
import { existsSync, writeFileSync } from 'node:fs'
import { readBoundedText } from '../bounded-input'
import { numFlag, optNumFlag } from '../flags'
import { panel } from './ui'
import type { RegisteredCommand } from './registry'

function parseFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag)
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1]
  return undefined
}

function parseAll(args: string[], flag: string): string[] {
  const out: string[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && i + 1 < args.length) out.push(args[i + 1]!)
  }
  return out
}

const TIERS = DIVISION_ORDER.join('|')
const USAGE =
  'Usage: learning-hub leagues [list | create <slug> "<title>" […] | join <slug> <handle> | standings <slug> [--tier t] | players <slug> | points <slug> <handle> [--reviews N|--focus-minutes N] | close-round <slug> | rounds <slug> | duel … | tournament …]'

function fail(msg: string): void {
  console.error(msg)
  process.exitCode = 1
}

function listLeaguesCommand(): void {
  const rows = listLeagueRows()
  if (rows.length === 0) {
    console.log('No leagues yet — try `learning-hub leagues create spring "Spring Season"`.')
    return
  }
  console.log(
    panel(
      'LEAGUES',
      rows.map(
        (l) =>
          `${l.slug}  ${l.title}\n     round ${l.currentRound} · ${l.roundLengthDays}-day rounds · promotes ${l.promotionSlots} / relegates ${l.relegationSlots}`,
      ),
    ),
  )
}

function createLeagueCommand(args: string[]): void {
  const [slug, title] = args
  if (!slug || !title?.trim()) {
    return fail(
      'Usage: learning-hub leagues create <slug> "<title>" [--season-start DATE] [--round-days N] [--promote N] [--relegate N]',
    )
  }
  if (getLeagueBySlug(slug)) return fail(`league already exists: ${slug}`)
  try {
    const league = createLeagueRow({
      slug,
      title,
      seasonStart: parseFlag(args, '--season-start'),
      roundLengthDays: num(parseFlag(args, '--round-days')),
      seasonLengthRounds: num(parseFlag(args, '--season-rounds')),
      promotionSlots: num(parseFlag(args, '--promote')),
      relegationSlots: num(parseFlag(args, '--relegate')),
    })
    console.log(
      `Created league ${league.slug} — "${league.title}" (season starts ${league.seasonStart}).`,
    )
  } catch (err) {
    fail(err instanceof Error ? err.message : 'league creation failed')
  }
}

function num(v: string | undefined): number | undefined {
  return optNumFlag(v, 'numeric option')
}

function joinCommand(args: string[]): void {
  const [slug, handle] = args
  if (!slug || !handle) return fail('Usage: learning-hub leagues join <slug> <handle>')
  try {
    const p = joinLeagueRow(slug, handle)
    console.log(`${p.handle} joined ${slug} in ${p.tier} (elo ${p.elo}).`)
  } catch (err) {
    fail(err instanceof Error ? err.message : 'join failed')
  }
}

function standingsCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues standings <slug> [--tier tier]')
  const tier = parseFlag(args, '--tier') as DivisionTier | undefined
  if (tier && !DIVISION_ORDER.includes(tier)) return fail(`tier must be one of: ${TIERS}`)
  if (tier) {
    const rows = leagueStandings(slug, tier)
    console.log(
      panel(
        `STANDINGS · ${slug} · ${tier}`,
        rows.length > 0
          ? rows.map((r, i) => `${i + 1}. ${r.handle} — ${r.points} pts (${r.seasonPoints} season)`)
          : ['no players in this division'],
      ),
    )
    return
  }
  console.log(
    panel(
      `STANDINGS · ${slug}`,
      DIVISION_ORDER.map((t) => {
        const rows = leagueStandings(slug, t)
        const body =
          rows.length > 0
            ? rows
                .slice(0, 5)
                .map(
                  (r, i) => `  ${i + 1}. ${r.handle} — ${r.points} pts (${r.seasonPoints} season)`,
                )
                .join('\n')
            : '  (empty)'
        return `${t.toUpperCase()}\n${body}`
      }).concat(`Champion: ${leagueChampion(slug) ?? '—'}`),
    ),
  )
}

function playersCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues players <slug>')
  const rows = listLeaguePlayers(slug)
  console.log(
    panel(
      `PLAYERS · ${slug}`,
      rows.length > 0
        ? rows.map(
            (p) =>
              `${p.handle} [${p.tier}] — ${p.points} pts, ${p.seasonPoints} season · ${p.roundsWon} rounds won · duels ${p.duelsWon}W/${p.duelsLost}L · elo ${p.elo}`,
          )
        : ['no players yet'],
    ),
  )
}

function pointsCommand(args: string[]): void {
  const [slug, handle] = args
  const reviews = num(parseFlag(args, '--reviews'))
  const focus = num(parseFlag(args, '--focus-minutes'))
  if (!slug || !handle || (reviews === undefined && focus === undefined)) {
    return fail(
      'Usage: learning-hub leagues points <slug> <handle> [--reviews N | --focus-minutes N] (friendly/self-reported — prefer `leagues sync` for activity-derived scoring)',
    )
  }
  try {
    const event =
      reviews !== undefined
        ? ({ kind: 'reviews', handle, count: reviews } as const)
        : ({ kind: 'focus', handle, minutes: focus! } as const)
    const p = awardLeaguePoints(slug, event)
    if (!p) return fail(`${handle} is not in ${slug}`)
    console.log(`${p.handle} now has ${p.points} points this round in ${slug}.`)
  } catch (err) {
    fail(err instanceof Error ? err.message : 'points failed')
  }
}

function syncCommand(args: string[]): void {
  const [slug, handle] = args
  if (!slug || !handle) return fail('Usage: learning-hub leagues sync <slug> <handle>')
  try {
    const r = syncLeaguePoints(slug, handle)
    if (r.established) {
      console.log(
        `Activity cursor established for ${slug} — only activity from now on can be credited (nothing retroactive).`,
      )
    } else {
      console.log(
        `${handle} credited ${r.reviews} reviews + ${r.focusMinutes} focus minutes → ${r.points} points this round in ${slug}.`,
      )
    }
  } catch (err) {
    fail(err instanceof Error ? err.message : 'sync failed')
  }
}

function profileCommand(args: string[]): void {
  const [slug, handle] = args
  if (!slug || !handle) return fail('Usage: learning-hub leagues profile <slug> <handle>')
  const profile = leaguePlayerProfile(slug, handle)
  if (!profile) return fail(`player not found: ${handle} in ${slug}`)
  const { player, record, eloHistory, rank } = profile
  const lines = [
    `${player.tier} · rank #${rank} · round ${player.points} pts · season ${player.seasonPoints}`,
    `duels ${record.wins}W/${record.draws}D/${record.losses}L · rounds won ${player.roundsWon}`,
    `elo ${player.elo}${eloHistory.length > 0 ? ` (${eloHistory[0]!.result} ${eloHistory[0]!.eloBefore} → ${eloHistory[0]!.eloAfter} vs ${eloHistory[0]!.opponent})` : ''}`,
  ]
  console.log(panel(`${handle} @ ${slug}`, lines))
}

function seasonsCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues seasons <slug>')
  const seasons = listLeagueSeasons(slug)
  if (seasons.length === 0) return console.log(`No completed seasons for ${slug} yet.`)
  for (const s of seasons) {
    const top = s.finalStandingsJson[0]
    console.log(
      `season ${s.season} · champion ${s.champion ?? '—'} · ${s.finalStandingsJson.length} players` +
        (top ? ` · top: ${top.handle} (${top.tier}, ${top.seasonPoints} pts)` : ''),
    )
  }
}

function closeDueCommand(): void {
  const closed = closeDueRounds()
  if (closed.length === 0) {
    console.log('No league rounds are due.')
    return
  }
  for (const c of closed) console.log(`${c.slug}: closed round ${c.roundClosed}`)
  console.log(`Closed ${closed.length} round(s).`)
}

function closeRoundCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues close-round <slug>')
  try {
    const r = closeLeagueRound(slug)
    const lines = [
      ...r.promoted.map((p) => `↑ ${p.handle} ${p.from} → ${p.to}`),
      ...r.relegated.map((p) => `↓ ${p.handle} ${p.from} → ${p.to}`),
    ]
    console.log(
      panel(`ROUND ${r.round.round} CLOSED · ${slug}`, lines.length > 0 ? lines : ['no movement']),
    )
  } catch (err) {
    fail(err instanceof Error ? err.message : 'close-round failed')
  }
}

function roundsCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues rounds <slug>')
  const rows = listLeagueRounds(slug)
  console.log(
    panel(
      `ROUNDS · ${slug}`,
      rows.length > 0
        ? rows.map(
            (r) =>
              `round ${r.round} (closed ${r.closedAt.slice(0, 10)}) — ${r.promotionsJson.length} promoted, ${r.relegationsJson.length} relegated`,
          )
        : ['no closed rounds yet'],
    ),
  )
}

function duelCommand(args: string[]): void {
  const sub = args[0]
  if (sub === 'rematch') {
    const [, duelSlug, newSlug] = args
    if (!duelSlug || !newSlug)
      return fail('Usage: learning-hub leagues duel rematch <duelSlug> <newSlug>')
    try {
      const d = rematchLeagueDuel(duelSlug, newSlug)
      console.log(
        `Rematch ${d.slug}: ${d.playerA} vs ${d.playerB} (same prompts, swapped seating).`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'rematch failed')
    }
    return
  }
  if (sub === 'create') {
    const [, slug, playerA, playerB] = args
    const prompts = parseAll(args, '--prompt').map((raw) => {
      const [id, question, answers] = raw.split('::')
      if (!id || !question || !answers)
        throw new Error('--prompt must be "id::question::ans1|ans2"')
      return { id, question, answers: answers.split('|') }
    })
    if (!slug || !playerA || !playerB || prompts.length === 0) {
      return fail(
        'Usage: learning-hub leagues duel create <slug> <playerA> <playerB> --prompt "id::question::ans1|ans2" [--league s]',
      )
    }
    try {
      const d = createLeagueDuel({
        slug,
        playerA,
        playerB,
        prompts,
        leagueSlug: parseFlag(args, '--league'),
      })
      console.log(
        `Duel ${d.slug} created: ${d.playerA} vs ${d.playerB} (${prompts.length} prompts).`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'duel creation failed')
    }
    return
  }
  if (sub === 'from-deck') {
    const [, slug, deckId, playerA, playerB] = args
    if (!slug || !deckId || !playerA || !playerB) {
      return fail(
        'Usage: learning-hub leagues duel from-deck <slug> <deckId> <playerA> <playerB> [--league s] [--limit N] [--seed N]',
      )
    }
    try {
      const d = createDuelFromDeck({
        slug,
        deckId: numFlag(deckId, '<deckId>', 0, { int: true, min: 1 }),
        playerA,
        playerB,
        leagueSlug: parseFlag(args, '--league'),
        limit: num(parseFlag(args, '--limit')),
        seed: num(parseFlag(args, '--seed')),
      })
      console.log(`Duel ${d.slug} created from deck ${deckId} (${d.promptsJson.length} prompts).`)
    } catch (err) {
      fail(err instanceof Error ? err.message : 'duel creation failed')
    }
    return
  }
  if (sub === 'answer') {
    const [, slug, side] = args
    const answers = parseAll(args, '--answer').map((raw) => {
      const [promptId, answer, ms] = raw.split('::')
      if (!promptId || answer === undefined || !ms)
        throw new Error('--answer must be "promptId::answer::ms"')
      return { promptId, answer, elapsedMs: numFlag(ms, '--answer elapsed ms', 0, { min: 0 }) }
    })
    if (!slug || (side !== 'A' && side !== 'B') || answers.length === 0) {
      return fail(
        'Usage: learning-hub leagues duel answer <slug> <A|B> --answer "promptId::answer::ms"',
      )
    }
    try {
      const r = submitDuelAnswers(slug, side, answers)
      console.log(
        r.decided
          ? `Duel ${slug} decided — winner: ${r.winner ?? 'draw'}.`
          : `Answers recorded for side ${side}; waiting on the other player.`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'answer submission failed')
    }
    return
  }
  if (sub === 'list') {
    const rows = listLeagueDuels({
      leagueSlug: parseFlag(args, '--league'),
      status: parseFlag(args, '--status') as 'open' | 'complete' | undefined,
    })
    console.log(
      panel(
        'DUELS',
        rows.length > 0
          ? rows.map(
              (d) =>
                `${d.slug} [${d.status}] ${d.playerA} vs ${d.playerB}${d.winner ? ` — winner ${d.winner}` : d.status === 'complete' ? ' — draw' : ''}`,
            )
          : ['no duels yet'],
      ),
    )
    return
  }
  fail('Usage: learning-hub leagues duel [create|from-deck|answer|list] …')
}

function tournamentCommand(args: string[]): void {
  const sub = args[0]
  if (sub === 'create') {
    const [, slug, title, seedsRaw] = args
    const seeds = (seedsRaw ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!slug || !title?.trim() || seeds.length < 2) {
      return fail(
        'Usage: learning-hub leagues tournament create <slug> "<title>" <seed1,seed2,…> [--league s]',
      )
    }
    try {
      const t = createLeagueTournament({
        slug,
        title,
        seeds,
        leagueSlug: parseFlag(args, '--league'),
      })
      console.log(
        `Tournament ${t.slug} created with ${seeds.length} seeds (${t.matchesJson.length} matches).`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'tournament creation failed')
    }
    return
  }
  if (sub === 'seed') {
    const [, slug, title] = args
    const league = parseFlag(args, '--league')
    const sizeRaw = parseFlag(args, '--size')
    const size = optNumFlag(sizeRaw, '--size', { int: true, min: 2, max: 1024 })
    if (!slug || !title?.trim() || !league) {
      return fail(
        'Usage: learning-hub leagues tournament seed <slug> "<title>" --league <slug> [--size N]',
      )
    }
    try {
      const t = seedLeagueTournamentFromStandings({ slug, title, leagueSlug: league, size })
      console.log(
        `Tournament ${t.slug} seeded from ${league} standings: ${t.seedsJson.join(', ')}.`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'tournament seeding failed')
    }
    return
  }
  if (sub === 'open') {
    const [, slug] = args
    if (!slug) return fail('Usage: learning-hub leagues tournament open <slug>')
    const matches = openTournamentMatches(slug)
    console.log(
      panel(
        `OPEN MATCHES · ${slug}`,
        matches.length > 0
          ? matches.map((m) => `round ${m.round} #${m.position}: ${m.playerA} vs ${m.playerB}`)
          : ['no playable matches right now'],
      ),
    )
    return
  }
  if (sub === 'result') {
    const [, slug, round, position, winner] = args
    if (!slug || !round || position === undefined || !winner) {
      return fail(
        'Usage: learning-hub leagues tournament result <slug> <round> <position> <winner> [--duel id]',
      )
    }
    try {
      const t = recordTournamentMatchResult(
        slug,
        numFlag(round, '<round>', 0, { int: true, min: 1 }),
        numFlag(position, '<position>', 0, { int: true, min: 0 }),
        winner,
        parseFlag(args, '--duel'),
      )
      console.log(
        t.status === 'complete'
          ? `Tournament ${slug} complete — champion: ${t.champion}.`
          : `Recorded: ${winner} advances in ${slug}.`,
      )
    } catch (err) {
      fail(err instanceof Error ? err.message : 'result rejected')
    }
    return
  }
  if (sub === 'list') {
    const rows = listLeagueTournaments({
      leagueSlug: parseFlag(args, '--league'),
      status: parseFlag(args, '--status') as 'open' | 'complete' | undefined,
    })
    console.log(
      panel(
        'TOURNAMENTS',
        rows.length > 0
          ? rows.map(
              (t) =>
                `${t.slug} [${t.status}] ${t.title} — ${t.seedsJson.length} seeds${t.champion ? ` · champion ${t.champion}` : ''}`,
            )
          : ['no tournaments yet'],
      ),
    )
    return
  }
  fail('Usage: learning-hub leagues tournament [create|open|result|list] …')
}

function exportCommand(args: string[]): void {
  const slug = args[0]
  if (!slug) return fail('Usage: learning-hub leagues export <slug> [--out FILE]')
  const transfer = exportLeague(slug)
  if (!transfer) return fail(`League not found: ${slug}`)
  const json = JSON.stringify(transfer, null, 2)
  const out = parseFlag(args, '--out')
  if (out) {
    writeFileSync(out, json, 'utf8')
    console.log(
      `Exported ${slug} to ${out} (${transfer.payload.players.length} players, ${transfer.payload.duels.length} duels, ${transfer.payload.rounds.length} closed rounds).`,
    )
  } else {
    console.log(json)
  }
}

function importCommand(args: string[]): void {
  const file = args[0]
  if (!file) return fail('Usage: learning-hub leagues import <file>')
  if (!existsSync(file)) return fail(`File not found: ${file}`)
  let raw: string
  try {
    raw = readBoundedText(file)
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'could not read file')
  }
  try {
    const league = importLeague(raw)
    console.log(`Imported league '${league.slug}' (${league.title}).`)
  } catch (err) {
    fail(err instanceof Error ? err.message : 'import failed')
  }
}

function h2hCommand(args: string[]): void {
  const [slug, a, b] = args
  if (!slug || !a || !b) return fail('Usage: learning-hub leagues h2h <slug> <handleA> <handleB>')
  const h2h = leagueHeadToHead(slug, a, b)
  if (!h2h) return fail('League or player not found.')
  const s = h2h.summary
  const lead = h2h.leader.leader ? `${h2h.leader.leader} leads by ${h2h.leader.edge}` : 'all square'
  console.log(
    panel(`${a} vs ${b} in ${slug}`, [
      `Duels: ${s.duels} (${s.winsA}-${s.draws}-${s.winsB}) — ${lead}`,
      `Accuracy: ${a} ${(s.accuracyA * 100).toFixed(0)}% vs ${b} ${(s.accuracyB * 100).toFixed(0)}%`,
      `Avg correct speed: ${a} ${s.avgCorrectMsA}ms vs ${b} ${s.avgCorrectMsB}ms`,
      `Streaks: ${a} ${s.streakA} / ${b} ${s.streakB}`,
      `Elo: ${a} ${h2h.elo.eloA} vs ${b} ${h2h.elo.eloB} (gap ${h2h.elo.gap})`,
      ...(h2h.recentDuels.length > 0
        ? [`Recent: ${h2h.recentDuels.map((d) => `${d.duelId}→${d.winner ?? 'draw'}`).join(', ')}`]
        : []),
    ]),
  )
}

function achievementsCommand(args: string[]): void {
  const [slug, handle] = args
  if (!slug || !handle) return fail('Usage: learning-hub leagues achievements <slug> <handle>')
  const fresh = syncLeagueAchievements(slug, handle)
  const all = listLeagueAchievements(slug, handle)
  if (all.length === 0) {
    console.log(
      `No achievements yet for ${handle} in ${slug}. Win duels, climb divisions, take rounds.`,
    )
    return
  }
  console.log(
    panel(
      `${handle} in ${slug} — ${all.length} achievement${all.length === 1 ? '' : 's'}`,
      all.map(
        (a) =>
          `${fresh.some((f) => f.achievementId === a.achievementId) ? 'NEW ' : ''}${a.title} — ${a.description}`,
      ),
    ),
  )
}

function duelStatsCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues duel-stats <slug>')
  const stats = leagueDuelStats(slug)
  if (stats === null) return fail(`League not found: ${slug}`)
  if (stats.length === 0) return console.log('No completed duels yet.')
  const pct = (x: number) => `${Math.round(x * 100)}%`
  const lines = ['handle | W-L-D | win% | accuracy | ms/correct | streak (best)']
  for (const st of stats)
    lines.push(
      `${st.handle} | ${st.wins}-${st.losses}-${st.draws} | ${pct(st.winRate)} | ${pct(st.avgAccuracy)} | ${
        st.avgCorrectTimeMs === null ? '-' : Math.round(st.avgCorrectTimeMs)
      } | ${st.currentStreak} (${st.bestStreak})`,
    )
  console.log(lines.join('\n'))
}

function scheduleCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues schedule <slug>')
  const p = leagueRoundPreview(slug, { upcoming: 5 })
  if (!p) return fail(`League not found: ${slug}`)
  const days = Math.round(Math.abs(p.msUntilRoundEnd) / 86_400_000)
  const lines = [
    `${p.title} — round ${p.currentRound} of ${p.seasonLengthRounds} (${p.roundLengthDays}-day rounds)`,
    `current round: ${p.current.startsAt.slice(0, 10)} -> ${p.current.endsAt.slice(0, 10)} (${
      p.dueNow ? `DUE — ${days}d overdue` : `${days}d left`
    })`,
    `season ends ${p.seasonEndsAt.slice(0, 10)} · ${p.roundsRemaining} rounds remaining`,
  ]
  if (p.upcoming.length > 0) {
    lines.push('', 'Upcoming:')
    for (const u of p.upcoming)
      lines.push(`  round ${u.round}: ${u.startsAt.slice(0, 10)} -> ${u.endsAt.slice(0, 10)}`)
  }
  console.log(lines.join('\n'))
}

function digestCommand(args: string[]): void {
  const [slug] = args
  if (!slug) return fail('Usage: learning-hub leagues digest <slug>')
  const d = buildLeagueDigest(slug)
  if (!d) return fail(`League not found: ${slug}`)
  const lines = [
    `${d.title} — weekly digest (${d.generatedAt.slice(0, 10)})`,
    `${d.playerCount} players · ${d.roundsClosed} rounds closed · ${d.duels.open} open duels · ${d.duels.completed} completed`,
  ]
  for (const div of d.divisions) {
    lines.push('', `[${div.tier}]`)
    for (const [i, p] of div.standings.entries())
      lines.push(
        `  #${i + 1} ${p.handle} — ${p.seasonPoints} season pts · ${p.roundsWon} rounds won · elo ${p.elo}`,
      )
  }
  if (d.lastRound) {
    lines.push(
      '',
      `Last round (#${d.lastRound.round}, closed ${d.lastRound.closedAt.slice(0, 10)}):`,
    )
    for (const w of d.lastRound.winners) lines.push(`  winner [${w.tier}]: ${w.handle}`)
    for (const m of d.lastRound.promotions)
      lines.push(`  promoted: ${m.handle} ${m.from} -> ${m.to}`)
    for (const m of d.lastRound.relegations)
      lines.push(`  relegated: ${m.handle} ${m.from} -> ${m.to}`)
  }
  if (d.eloMovers.length > 0) {
    lines.push('', 'Elo movers (7d):')
    for (const m of d.eloMovers)
      lines.push(
        `  ${m.handle} ${m.delta > 0 ? '+' : ''}${m.delta} over ${m.duels} duel${m.duels === 1 ? '' : 's'}`,
      )
  }
  if (d.newAchievements.length > 0) {
    lines.push('', 'New badges (7d):')
    for (const a of d.newAchievements) lines.push(`  ${a.handle}: ${a.achievementId}`)
  }
  if (d.duels.recentCompleted.length > 0) {
    lines.push('', 'Recent duels:')
    for (const r of d.duels.recentCompleted)
      lines.push(`  ${r.slug}: ${r.playerA} vs ${r.playerB} -> ${r.winner ?? 'draw'}`)
  }
  console.log(lines.join('\n'))
}

function divisionCommand(args: string[]): void {
  const [slug, tier] = args
  if (!slug || !tier) return fail('Usage: learning-hub leagues division <slug> <tier>')
  if (!DIVISION_ORDER.includes(tier as DivisionTier))
    return fail(`Unknown tier: ${tier} (${DIVISION_ORDER.join(', ')})`)
  const d = leagueDivisionDetail(slug, tier as DivisionTier)
  if (!d) return fail(`League not found: ${slug}`)
  const lines = [
    ...d.standings.map(
      (p, i) => `#${i + 1} ${p.handle} — ${p.points} pts (${p.seasonPoints} season) · elo ${p.elo}`,
    ),
    ...(d.standings.length === 0 ? ['(empty division)'] : []),
    ...(d.roundHistory.length > 0
      ? [
          '',
          'Round winners:',
          ...d.roundHistory.slice(0, 5).map((r) => `  round ${r.round}: ${r.winner}`),
        ]
      : []),
    ...(d.movements.length > 0
      ? [
          '',
          'Movement:',
          ...d.movements
            .slice(0, 8)
            .map((m) => `  round ${m.round}: ${m.handle} ${m.kind.replace('_', ' ')}`),
        ]
      : []),
    ...(d.duels.length > 0
      ? [
          '',
          'Division duels:',
          ...d.duels
            .slice(0, 5)
            .map((x) => `  ${x.slug}: ${x.playerA} vs ${x.playerB} → ${x.winner ?? x.status}`),
        ]
      : []),
  ]
  console.log(panel(`${slug} — ${tier} division`, lines))
}

function leaguesCommand(args: string[]): void {
  const sub = args[0] || 'list'
  if (sub === 'list') return listLeaguesCommand()
  if (sub === 'create') return createLeagueCommand(args.slice(1))
  if (sub === 'join') return joinCommand(args.slice(1))
  if (sub === 'standings') return standingsCommand(args.slice(1))
  if (sub === 'profile') return profileCommand(args.slice(1))
  if (sub === 'players') return playersCommand(args.slice(1))
  if (sub === 'points') return pointsCommand(args.slice(1))
  if (sub === 'sync') return syncCommand(args.slice(1))
  if (sub === 'close-round') return closeRoundCommand(args.slice(1))
  if (sub === 'close-due') return closeDueCommand()
  if (sub === 'rounds') return roundsCommand(args.slice(1))
  if (sub === 'seasons') return seasonsCommand(args.slice(1))
  if (sub === 'h2h') return h2hCommand(args.slice(1))
  if (sub === 'achievements') return achievementsCommand(args.slice(1))
  if (sub === 'division') return divisionCommand(args.slice(1))
  if (sub === 'digest') return digestCommand(args.slice(1))
  if (sub === 'schedule') return scheduleCommand(args.slice(1))
  if (sub === 'duel-stats') return duelStatsCommand(args.slice(1))
  if (sub === 'export') return exportCommand(args.slice(1))
  if (sub === 'import') return importCommand(args.slice(1))
  if (sub === 'duel') return duelCommand(args.slice(1))
  if (sub === 'tournament') return tournamentCommand(args.slice(1))
  fail(USAGE)
}

export const leaguesCommands: RegisteredCommand[] = [
  {
    name: 'leagues',
    description: 'Competitive leagues, duels, and tournaments',
    usage: '[list|create|join|standings|players|points|close-round|rounds|duel|tournament]',
    run: (runArgs) => leaguesCommand(runArgs),
  },
]
