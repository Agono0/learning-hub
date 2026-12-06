/**
 * @file packages/core/tests/implementation-intentions-arabic.test.ts
 * @description IMI-101 rule 6: an Arabic plan is scored on the same markers as its English
 * twin, so the rubric no longer caps Arabic triggers at 60 and ignores Arabic actions.
 */
import { describe, expect, it } from 'vitest'
import { evaluatePlanQuality, type IfThenPlan } from '../src/implementation-intentions'

const plan = (over: Partial<IfThenPlan>): IfThenPlan => ({
  id: 'p1',
  goal: 'g',
  trigger: 'x',
  triggerKind: 'event',
  action: 'y',
  ...over,
})

describe('Arabic plan quality', () => {
  it('scores the Arabic twin of the best English plan the same', () => {
    const en = evaluatePlanQuality(
      plan({
        trigger: 'after I close my laptop at 6 pm every evening',
        action: 'open the textbook and solve three problems',
        obstacle: 'I get tired',
        obstacleResponse: 'I stand up and wash my face first',
      }),
    )
    const ar = evaluatePlanQuality(
      plan({
        trigger: 'بعد أن أغلق حاسوبي في السادسة مساءً كل يوم',
        action: 'افتح الكتاب وحل ثلاث مسائل',
        obstacle: 'أشعر بالتعب',
        obstacleResponse: 'أقف وأغسل وجهي أولا',
      }),
    )
    expect(ar.qualityIndex).toBe(en.qualityIndex)
    expect(ar.triggerSpecificity).toBe(en.triggerSpecificity)
    expect(ar.actionOperationality).toBe(en.actionOperationality)
  })

  it('lifts specificity above the old 60 cap with an event and a time word', () => {
    const q = evaluatePlanQuality(plan({ trigger: 'بعد صلاة الفجر مباشرة كل صباح', action: 'x' }))
    expect(q.triggerSpecificity).toBeGreaterThan(60)
  })

  it('does not read a marker inside a longer word', () => {
    // "بعدما" is another word; "العصرية" contains "العصر" but is not it.
    const q = evaluatePlanQuality(plan({ trigger: 'في الحياة العصرية', action: 'x' }))
    const none = evaluatePlanQuality(plan({ trigger: 'في الحياة القديمة', action: 'x' }))
    expect(q.triggerSpecificity).toBe(none.triggerSpecificity)
  })

  it('reads Arabic-Indic digits as a clock time through the colon', () => {
    const q = evaluatePlanQuality(plan({ trigger: 'الساعة ٦:٣٠ في المطبخ', action: 'x' }))
    const none = evaluatePlanQuality(plan({ trigger: 'الساعة سادسة في المطبخ', action: 'x' }))
    expect(q.triggerSpecificity).toBeGreaterThan(none.triggerSpecificity)
  })

  it('penalises a vague Arabic action and rewards a concrete one', () => {
    const vague = evaluatePlanQuality(plan({ action: 'سأحاول أن أذاكر ربما' }))
    const concrete = evaluatePlanQuality(plan({ action: 'افتح الكتاب' }))
    expect(concrete.actionOperationality).toBeGreaterThan(vague.actionOperationality)
  })

  it('leaves English scoring untouched', () => {
    const q = evaluatePlanQuality(
      plan({
        trigger: 'after I close my laptop at 6 pm every evening',
        action: 'open the textbook and solve three problems',
        obstacle: 'tired',
        obstacleResponse: 'wash face',
      }),
    )
    expect(q.qualityIndex).toBe(93)
  })
})
