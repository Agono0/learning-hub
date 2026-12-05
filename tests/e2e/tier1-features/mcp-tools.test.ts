import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { McpTestClient } from '../helpers/mcp-client'
import { getActiveDbPath } from '../helpers/setup'
import type { IdeaRow, NoteRow } from '../helpers/rows'

describe('Tier 1: MCP Server Tools Execution', () => {
  let client: McpTestClient

  beforeAll(async () => {
    client = new McpTestClient(getActiveDbPath())
    await client.start()
  }, 40000)

  afterAll(() => {
    client?.stop()
  })

  it('lists registered MCP tools via tools/list', async () => {
    const tools = await client.listTools()
    expect(Array.isArray(tools)).toBe(true)
    const toolNames = tools.map((t) => t.name)

    expect(toolNames).toContain('idea_create')
    expect(toolNames).toContain('idea_search')
    expect(toolNames).toContain('note_create')
    expect(toolNames).toContain('review_log')
    expect(toolNames).toContain('review_stats')
    expect(toolNames).toContain('goal_woop')
    expect(toolNames).toContain('focus_summary')
    expect(toolNames).toContain('quote_random')
    expect(toolNames).toContain('card_generate')
    expect(toolNames).toContain('search')
    expect(toolNames).toContain('fsrs_optimize')
    expect(toolNames).toContain('starter_install')
    expect(toolNames).toContain('cloud_sync')
    expect(toolNames).toContain('habit_list')
    expect(toolNames).toContain('habit_checkin')
    expect(toolNames).toContain('journal_write')
    expect(toolNames).toContain('journal_search')
    expect(toolNames).toContain('physio_log')
    expect(toolNames).toContain('reading_list')
    expect(toolNames).toContain('reading_add')
    expect(toolNames).toContain('study_plan_get')
    expect(toolNames).toContain('study_plan_set')
    expect(toolNames).toContain('gkt_session')
    expect(toolNames).toContain('dialectic_arena')
    expect(toolNames).toContain('palace_list')
    expect(toolNames).toContain('palace_add_locus')
    expect(toolNames).toContain('world_state')
    expect(toolNames).toContain('world_market_buy')
    expect(toolNames).toContain('generation_ladder')
    expect(toolNames).toContain('feynman_eval')
    expect(toolNames).toContain('metacognition_eval')
    expect(toolNames).toContain('guild_list')
    expect(toolNames).toContain('guild_join')
    expect(toolNames).toContain('audio_schedule')
    expect(toolNames).toContain('cognitive_load_report')
    expect(toolNames).toContain('boss_status')
  })

  it('captures and searches ideas via idea_create and idea_search', async () => {
    const createRes = await client.callTool<{ ok: boolean; idea: IdeaRow }>('idea_create', {
      title: 'MCP Autonomous Spaced Repetition Agent',
      content: 'An agent that creates review decks from chat sessions automatically.',
      tags: ['mcp', 'automation'],
    })

    expect(createRes.ok).toBe(true)
    expect(createRes.idea.id).toBeDefined()
    expect(createRes.idea.title).toBe('MCP Autonomous Spaced Repetition Agent')

    const searchRes = await client.callTool<{ count: number; ideas: IdeaRow[] }>('idea_search', {
      query: 'Autonomous',
    })
    expect(searchRes.count).toBeGreaterThanOrEqual(1)
    expect(searchRes.ideas.some((i) => i.title.includes('Autonomous'))).toBe(true)
  })

  it('creates notes and resolves wikilinks via note_create', async () => {
    const res = await client.callTool<{
      ok: boolean
      note: NoteRow
      wikilinksUnresolved: string[]
    }>('note_create', {
      title: 'Hebbian Learning Principle',
      content: 'Neurons that fire together wire together. Contextualized in [[Neural Plasticity]].',
      supertag: 'DEFINITION',
    })

    expect(res.ok).toBe(true)
    expect(res.note.id).toBeDefined()
    expect(res.note.title).toBe('Hebbian Learning Principle')
    expect(Array.isArray(res.wikilinksUnresolved)).toBe(true)
  })

  it('retrieves review retention stats via review_stats', async () => {
    const res = await client.callTool<{ trueRetention: unknown; dueCount: number }>(
      'review_stats',
      {},
    )

    expect(res.trueRetention).toBeDefined()
    expect(typeof res.dueCount).toBe('number')
  })

  it('generates basic cards without AI via card_generate', async () => {
    const res = await client.callTool<{ ok: boolean; created: number; cardIds: number[] }>(
      'card_generate',
      {
        text: 'What is neurogenesis? :: The creation of new neurons in the brain\nWhat is myelin? :: Insulating layer around nerves',
        deckName: 'MCP Neuroscience Deck',
      },
    )

    expect(res.ok).toBe(true)
    expect(res.created).toBe(2)
    expect(Array.isArray(res.cardIds)).toBe(true)
    expect(res.cardIds.length).toBe(2)
  })

  it('retrieves random quote via quote_random', async () => {
    const res = await client.callTool<{ quote: { text: string; author: string } }>(
      'quote_random',
      {},
    )

    expect(res.quote).toBeDefined()
    expect(res.quote.text).toBeDefined()
    expect(res.quote.author).toBeDefined()
  })

  it('executes search, fsrs_optimize, starter_install, and cloud_sync tools', async () => {
    const searchRes = await client.callTool<{ ok: boolean; count: number }>('search', {
      query: 'Hebbian',
      limit: 10,
    })
    expect(searchRes.ok).toBe(true)
    expect(searchRes.count).toBeGreaterThanOrEqual(1)

    const fsrsRes = await client.callTool<{ ok: boolean; desiredRetention: number }>(
      'fsrs_optimize',
      {
        mode: 'status',
      },
    )
    expect(fsrsRes.ok).toBe(true)
    expect(typeof fsrsRes.desiredRetention).toBe('number')

    const starterRes = await client.callTool<{ ok: boolean; courses: unknown[] }>(
      'starter_install',
      {
        action: 'list',
      },
    )
    expect(starterRes.ok).toBe(true)
    expect(Array.isArray(starterRes.courses)).toBe(true)
    expect(starterRes.courses.length).toBeGreaterThanOrEqual(3)

    const syncRes = await client.callTool<{ ok: boolean; sync: { provider: string } }>(
      'cloud_sync',
      {
        action: 'status',
      },
    )
    expect(syncRes.ok).toBe(true)
    expect(syncRes.sync.provider).toBeDefined()
  })

  it('manages habits, journal, and physio via lifestyle tools (Batch C1)', async () => {
    // 1. habit_list
    const habitsRes = await client.callTool<{
      ok: boolean
      habits: Array<{ id: number; name: string }>
    }>('habit_list', {})
    expect(habitsRes.ok).toBe(true)
    expect(Array.isArray(habitsRes.habits)).toBe(true)

    // 2. habit_checkin
    if (habitsRes.habits.length > 0) {
      const habitId = habitsRes.habits[0].id
      const checkin1 = await client.callTool<{ ok: boolean; created: boolean; xpAwarded: number }>(
        'habit_checkin',
        { habitId, date: '2026-11-09' },
      )
      expect(checkin1.ok).toBe(true)

      // Idempotency: second checkin returns alreadyDone / created: false
      const checkin2 = await client.callTool<{
        ok: boolean
        created: boolean
        alreadyDone: boolean
        xpAwarded: number
      }>('habit_checkin', { habitId, date: '2026-11-09' })
      expect(checkin2.ok).toBe(true)
      expect(checkin2.created).toBe(false)
      expect(checkin2.alreadyDone).toBe(true)
      expect(checkin2.xpAwarded).toBe(0)
    }

    // 3. journal_write
    const writeRes = await client.callTool<{ ok: boolean; entry: { date: string; mood: number } }>(
      'journal_write',
      {
        date: '2026-11-09',
        mood: 5,
        smallWins: 'Completed MCP lifestyle tools parity test',
        gratitude: 'Disciplined codebase and fast tests',
      },
    )
    expect(writeRes.ok).toBe(true)
    expect(writeRes.entry.date).toBe('2026-11-09')
    expect(writeRes.entry.mood).toBe(5)

    // an empty or over-length write is refused and creates nothing
    const emptyRes = await client.callTool<{ ok: boolean; error: string }>('journal_write', {
      date: '2026-11-13',
    })
    expect(emptyRes.ok).toBe(false)
    expect(emptyRes.error).toContain('Write something')
    const blankRes = await client.callTool<{ ok: boolean; error: string }>('journal_write', {
      date: '2026-11-13',
      smallWins: '   ',
    })
    expect(blankRes.ok).toBe(false)
    expect(blankRes.error).toContain('Write something')

    // 4. journal_search
    // Journal search is off by default (spec 33.05 JRA-503): the entry just written is not returned.
    // The enabled path is covered by packages/db/tests/journal-privacy.test.ts.
    const searchRes = await client.callTool<{
      ok: boolean
      count: number
      entries: Array<{ date: string }>
      searchDisabled?: boolean
    }>('journal_search', { q: 'lifestyle' })
    expect(searchRes.ok).toBe(true)
    expect(searchRes.searchDisabled).toBe(true)
    expect(searchRes.count).toBe(0)
    expect(searchRes.entries).toEqual([])

    // 5. physio_log
    const physioRes = await client.callTool<{
      ok: boolean
      saved: boolean
      log: { sleepHours: number } | null
      insights: { caffeine: { cutoffTime: number }; arousal: { zone: string } }
    }>('physio_log', {
      date: '2026-11-09',
      sleepHours: 7.5,
      sleepQuality: 4,
      exerciseMinutes: 30,
      arousal: 6,
    })
    expect(physioRes.ok).toBe(true)
    expect(physioRes.saved).toBe(true)
    expect(physioRes.log?.sleepHours).toBe(7.5)
    expect(physioRes.insights.caffeine).toBeDefined()
    expect(physioRes.insights.arousal.zone).toBeDefined()

    // out-of-range values and impossible or future dates are rejected, not clamped
    const tooLong = await client
      .callTool<{ ok?: boolean }>('physio_log', { date: '2026-11-09', exerciseMinutes: 700 })
      .catch(() => ({ ok: false }))
    expect(tooLong.ok).not.toBe(true)
    const badDay = await client.callTool<{ ok: boolean; error?: string }>('physio_log', {
      date: '2026-99-99',
      sleepHours: 7,
    })
    expect(badDay.ok).toBe(false)
    const future = await client.callTool<{ ok: boolean; error?: string }>('physio_log', {
      date: '2999-01-01',
      sleepHours: 7,
    })
    expect(future.ok).toBe(false)
  })

  it('manages reading, study-plan, and gkt via learning-path tools (Batch C2)', async () => {
    // 1. reading_add & reading_list
    const addSource = await client.callTool<{
      ok: boolean
      source: { id: number; title: string; priority: number }
    }>('reading_add', {
      title: 'Active Recall vs Passive Review in Medical Education',
      content: 'Empirical study demonstrating long-term retention benefits of testing effects.',
      kind: 'article',
      priority: 85,
    })
    expect(addSource.ok).toBe(true)
    expect(addSource.source.id).toBeDefined()
    expect(addSource.source.priority).toBe(85)

    const listReading = await client.callTool<{
      ok: boolean
      count: number
      sources: Array<{ id: number; title: string }>
    }>('reading_list', { limit: 10 })
    expect(listReading.ok).toBe(true)
    expect(listReading.sources.some((s) => s.title.includes('Active Recall'))).toBe(true)

    // 2. study_plan_set & study_plan_get
    const planSet = await client.callTool<{
      ok: boolean
      plan: { weeklyMinutes: number; weeks: number }
      weeklyMinutes: number
    }>('study_plan_set', {
      weeklyMinutes: 240,
      restDay: 0,
    })
    expect(planSet.ok).toBe(true)
    expect(planSet.weeklyMinutes).toBe(240)

    const planGet = await client.callTool<{
      ok: boolean
      weeklyMinutes: number
      schedule: string[]
    }>('study_plan_get', { format: 'summary' })
    expect(planGet.ok).toBe(true)
    expect(planGet.weeklyMinutes).toBe(240)
    expect(Array.isArray(planGet.schedule)).toBe(true)

    // 3. gkt_session
    const gktStart = await client.callTool<{
      ok: boolean
      nodeCount: number
      concepts: Array<{ id: string; title: string; mastery: number }>
    }>('gkt_session', { action: 'start' })
    expect(gktStart.ok).toBe(true)
    expect(gktStart.nodeCount).toBeGreaterThanOrEqual(1)

    const conceptId = gktStart.concepts[0].id
    const gktAnswer = await client.callTool<{
      ok: boolean
      conceptId: string
      passed: boolean
      updatedMasteries: Record<string, number>
    }>('gkt_session', {
      action: 'answer',
      item: conceptId,
      correct: true,
    })
    expect(gktAnswer.ok).toBe(true)
    expect(gktAnswer.updatedMasteries[conceptId]).toBeDefined()
  })

  it('operates dialectic arena, spatial palaces, virtual world, and study guilds via community tools (Batch C3)', async () => {
    // 1. dialectic_arena: propose -> turn -> vote -> list
    const proposeRes = await client.callTool<{
      ok: boolean
      debate: { id: number; topic: string }
    }>('dialectic_arena', {
      action: 'propose',
      topic: 'Episodic vs Semantic Memory Consolidation',
      thesisAgentRole: 'Cognitive Neuroscientist',
      antithesisAgentRole: 'Behavioral Psychologist',
    })
    expect(proposeRes.ok).toBe(true)
    const debateId = proposeRes.debate.id
    expect(debateId).toBeDefined()

    const turnRes = await client.callTool<{
      ok: boolean
      debateId: number
      totalTurns: number
    }>('dialectic_arena', {
      action: 'turn',
      debateId,
      speaker: 'thesis_agent',
      speakerName: 'Neuroscientist',
      argumentText: 'Hippocampal sharp-wave ripples replay memories for neocortical transfer.',
    })
    expect(turnRes.ok).toBe(true)
    expect(turnRes.totalTurns).toBe(1)

    const voteRes = await client.callTool<{
      ok: boolean
      debateId: number
      verdict: string
      learnerScore: number
      xpAwarded: number
    }>('dialectic_arena', {
      action: 'vote',
      debateId,
      verdict: 'Synthesis favors complementary learning systems.',
      score: 95,
      xp: 20,
    })
    expect(voteRes.ok).toBe(true)
    expect(voteRes.learnerScore).toBe(95)
    expect(voteRes.xpAwarded).toBe(20)

    const listDebates = await client.callTool<{
      ok: boolean
      count: number
      debates: Array<{ id: number; topic: string; hasVerdict: boolean }>
    }>('dialectic_arena', { action: 'list', limit: 10 })
    expect(listDebates.ok).toBe(true)
    expect(listDebates.debates.some((d) => d.id === debateId && d.hasVerdict)).toBe(true)

    // 2. palace_add_locus & palace_list
    const addLocus = await client.callTool<{
      ok: boolean
      palaceId: number
      locus: { id: number; name: string; lociIndex: number }
    }>('palace_add_locus', {
      palaceName: 'Athenaeum of Cognitive Science',
      name: 'Grand Marble Archway',
      lociIndex: 0,
      vividImage: 'Massive ionic pillars pulsating with synaptic glow',
    })
    expect(addLocus.ok).toBe(true)
    expect(addLocus.palaceId).toBeDefined()
    expect(addLocus.locus.name).toBe('Grand Marble Archway')

    const listPalacesRes = await client.callTool<{
      ok: boolean
      count: number
      palaces: Array<{ id: number; name: string; lociCount: number }>
    }>('palace_list', {})
    expect(listPalacesRes.ok).toBe(true)
    expect(listPalacesRes.palaces.some((p) => p.name.includes('Athenaeum'))).toBe(true)

    // 3. world_state
    const worldRes = await client.callTool<{
      ok: boolean
      balance: number
      avatar: { characterId: string }
      forest: { totalTreesPlanted: number }
    }>('world_state', { userId: 'default' })
    expect(worldRes.ok).toBe(true)
    expect(worldRes.avatar.characterId).toBeDefined()
    expect(typeof worldRes.balance).toBe('number')

    // 4. guild_join & guild_list
    const joinRes = await client.callTool<{
      ok: boolean
      guildId: number
      alias: string
      joined: boolean
    }>('guild_join', {
      name: 'Memory Athletes Guild',
      tag: 'ATH',
      alias: 'agent_tester',
    })
    expect(joinRes.ok).toBe(true)
    expect(joinRes.joined).toBe(true)

    const listGuildsRes = await client.callTool<{
      ok: boolean
      count: number
      guilds: Array<{ id: number; name: string; tag: string }>
    }>('guild_list', { limit: 10 })
    expect(listGuildsRes.ok).toBe(true)
    expect(listGuildsRes.guilds.some((g) => g.tag === 'ATH')).toBe(true)
  })

  it('operates audio schedule, cognitive load report, and boss battle status via telemetry-audio tools (Batch C4)', async () => {
    // 1. audio_schedule: commute & tmr
    const commuteRes = await client.callTool<{
      ok: boolean
      kind: string
      count: number
      queue: Array<{ id: number; spokenFront: string; recallPauseMs: number }>
    }>('audio_schedule', { kind: 'commute', limit: 10 })
    expect(commuteRes.ok).toBe(true)
    expect(commuteRes.kind).toBe('commute')
    expect(Array.isArray(commuteRes.queue)).toBe(true)
    // Parity with the HTTP cue feed: every spoken card carries its silent recall pause.
    for (const item of commuteRes.queue) {
      expect(item.recallPauseMs).toBeGreaterThanOrEqual(2500)
      expect(item.recallPauseMs).toBeLessThanOrEqual(8000)
    }

    // The tool cap of 100 is lower than the repo clamp, so 150 must be refused, not clamped.
    const overLimit = await client.callTool<string>('audio_schedule', {
      kind: 'commute',
      limit: 150,
    })
    expect(String(overLimit)).toContain('Input validation error')
    expect(String(overLimit)).toContain('<=100')

    // A deck filter the tool did not have: an unknown deck yields an empty queue, not every card.
    const emptyDeckRes = await client.callTool<{ ok: boolean; count: number; queue: unknown[] }>(
      'audio_schedule',
      { kind: 'commute', limit: 10, deckId: 999_999 },
    )
    expect(emptyDeckRes.ok).toBe(true)
    expect(emptyDeckRes.count).toBe(0)
    expect(emptyDeckRes.queue).toHaveLength(0)

    const tmrRes = await client.callTool<{
      ok: boolean
      kind: string
      count: number
      cues: Array<{ cardId: number; timesCuedAwake: number }>
    }>('audio_schedule', { kind: 'tmr', action: 'mint', limit: 20 })
    expect(tmrRes.ok).toBe(true)
    expect(tmrRes.kind).toBe('tmr')
    expect(Array.isArray(tmrRes.cues)).toBe(true)

    // 2. cognitive_load_report
    const cogRes = await client.callTool<{
      ok: boolean
      count: number
      summary: {
        averageCli: number
        flowDistribution: Record<string, number>
      }
      events: Array<{ id: number; estimatedCli: number; flowZone: string }>
    }>('cognitive_load_report', { limit: 15 })
    expect(cogRes.ok).toBe(true)
    expect(typeof cogRes.summary.averageCli).toBe('number')
    expect(cogRes.summary.flowDistribution).toBeDefined()
    expect(Array.isArray(cogRes.events)).toBe(true)

    // 3. boss_status
    const bossRes = await client.callTool<{
      ok: boolean
      active: { id: number; bossKey: string; bossName: string; currentHp: number } | null
      roster: Array<{ key: string; name: string; maxHp: number; rewardXp: number }>
    }>('boss_status', { includeRoster: true })
    expect(bossRes.ok).toBe(true)
    expect(Array.isArray(bossRes.roster)).toBe(true)
    expect(bossRes.roster.some((b) => b.key === 'chronos')).toBe(true)
  })

  it('operates generation_ladder, feynman_eval, and metacognition_eval cognitive tools', async () => {
    // 1. generation_ladder challenge
    const genChallengeRes = await client.callTool<{
      ok: boolean
      action: string
      ladder: {
        concept: string
        tier: string
        tierLevel: number
        generationMultiplier: number
        maskedTarget?: string
      }
    }>('generation_ladder', {
      concept: 'Active Recall',
      text: 'Retrieval practice produces durable memory consolidation',
      tier: 'stem_completion',
    })
    expect(genChallengeRes.ok).toBe(true)
    expect(genChallengeRes.ladder.concept).toBe('Active Recall')
    expect(genChallengeRes.ladder.tierLevel).toBe(1)
    expect(genChallengeRes.ladder.generationMultiplier).toBe(1.35)

    // 2. generation_ladder evaluate
    const genEvalRes = await client.callTool<{
      ok: boolean
      action: string
      evaluation: {
        concept: string
        isCorrect: boolean
        similarityScore: number
        retentionMultiplier: number
      }
    }>('generation_ladder', {
      action: 'evaluate',
      concept: 'Active Recall',
      expectedAnswer: 'Retrieval practice produces durable memory consolidation',
      userAttempt: 'Retrieval practice produces durable memory consolidation',
      tier: 'stem_completion',
    })
    expect(genEvalRes.ok).toBe(true)
    expect(genEvalRes.evaluation.isCorrect).toBe(true)
    expect(genEvalRes.evaluation.similarityScore).toBe(1)

    // 3. feynman_eval
    const feynmanRes = await client.callTool<{
      ok: boolean
      report: {
        concept: string
        wordCount: number
        fleschReadingEase: number
        isTwelveYearOldAccessible: boolean
        explanatoryDepthScore: number
        socraticProbes: Array<{ prompt: string }>
      }
    }>('feynman_eval', {
      concept: 'Spaced Repetition',
      explanation:
        'Spaced repetition works because reviewing right when you are about to forget strengthens the memory connections in your brain.',
      initialConfidence: 4,
    })
    expect(feynmanRes.ok).toBe(true)
    expect(feynmanRes.report.concept).toBe('Spaced Repetition')
    expect(typeof feynmanRes.report.fleschReadingEase).toBe('number')
    expect(Array.isArray(feynmanRes.report.socraticProbes)).toBe(true)

    // 4. metacognition_eval
    const metaRes = await client.callTool<{
      ok: boolean
      trialsCount: number
      report: {
        brierScore: number
        bias: number
        status: string
        difficultyAdjustment: string
      }
    }>('metacognition_eval', { limit: 20 })
    expect(metaRes.ok).toBe(true)
    expect(metaRes.report).toBeDefined()
    expect(typeof metaRes.report.brierScore).toBe('number')
  })
})
