import { ar as copyCatalog1 } from '../src/i18n/catalogs/lanes/l51-course-new.ar'
import { en as copyCatalog2 } from '../src/i18n/catalogs/lanes/sync-queue'
/**
 * Task templates (spec 19.6, PLN-151): the placeholder rules, the fill, the import refusal and the
 * picker order.
 *
 * The point of each test is a rule a learner would feel if it broke: a template that saves with an
 * unfilled placeholder makes a task called "Review " and nobody notices until the list is full of
 * them; an import that drops an unknown field loses the estimate and the learner cannot tell why
 * the task is suddenly unplanned; a picker sorted by creation date buries the template used daily.
 */
import { describe, expect, it } from 'vitest'
import {
  TASK_TEMPLATE_FILE_VERSION,
  TASK_TEMPLATE_LIMITS,
  fillTaskTemplate,
  parseTaskTemplateFile,
  sortTemplatesForPicker,
  taskTemplateShapeSchema,
  templateFile,
  templatePlaceholders,
  validateTaskTemplate,
  type TaskTemplateShape,
} from '../src/planner/templates'

const shape = (patch: Partial<TaskTemplateShape> = {}): TaskTemplateShape => ({
  titlePattern: 'Review {{topic}} for {{course}}',
  estimateMs: 45 * 60_000,
  checklist: ['Re-read the summary', 'Answer the practice questions'],
  projectTitle: 'Term 1',
  tags: ['review'],
  ...patch,
})

describe('templatePlaceholders', () => {
  it('finds each name once, in the order it first appears', () => {
    expect(templatePlaceholders('{{topic}} then {{course}} then {{topic}}')).toEqual([
      'topic',
      'course',
    ])
  })

  it('reads an Arabic placeholder name as one name', () => {
    expect(templatePlaceholders('راجع {{الموضوع}} قبل {{الامتحان}}')).toEqual([
      copyCatalog1['l51.courseNew.field.topic'],
      'الامتحان',
    ])
  })

  it('ignores braces that are not a placeholder', () => {
    expect(templatePlaceholders('a {brace} and {{not a name!}} and {{ok_2}}')).toEqual(['ok_2'])
  })
})

describe('validateTaskTemplate', () => {
  it('accepts a template inside every limit', () => {
    const checked = validateTaskTemplate(shape())
    expect(checked.ok).toBe(true)
  })

  it('refuses a fourth placeholder and names the count', () => {
    const checked = validateTaskTemplate(
      shape({ titlePattern: '{{a}} {{b}} {{c}}', checklist: ['{{d}}'] }),
    )
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.issues[0]?.code).toBe('too-many-placeholders')
    expect(checked.issues[0]?.message).toContain('at most 3')
  })

  it('refuses a 21st checklist line', () => {
    const checked = validateTaskTemplate(
      shape({ checklist: Array.from({ length: 21 }, (_, i) => `step ${i}`) }),
    )
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.issues[0]?.code).toBe('too-many-checklist-items')
  })

  it('refuses a title pattern over the task title cap', () => {
    const checked = validateTaskTemplate(
      shape({ titlePattern: 'x'.repeat(TASK_TEMPLATE_LIMITS.titlePattern + 1) }),
    )
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.issues[0]?.code).toBe('title-too-long')
  })

  it('refuses an estimate over twelve hours', () => {
    const checked = validateTaskTemplate(shape({ estimateMs: 13 * 3_600_000 }))
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.issues[0]?.code).toBe('estimate-too-large')
  })

  it('refuses an unknown field and names it (rule 7)', () => {
    const checked = validateTaskTemplate({ ...shape(), color: 'red' })
    expect(checked.ok).toBe(false)
    if (checked.ok) return
    expect(checked.issues[0]?.code).toBe('unknown-field')
    expect(checked.issues[0]?.field).toBe('color')
  })

  it('treats a missing optional field as a shape error rather than filling a default', () => {
    const checked = validateTaskTemplate({ titlePattern: 'Review {{topic}}' })
    expect(checked.ok).toBe(false)
  })

  it('parses through the boundary schema the handlers use', () => {
    expect(taskTemplateShapeSchema.safeParse(shape()).success).toBe(true)
  })
})

describe('fillTaskTemplate', () => {
  it('fills the title and the checklist, and trims the result', () => {
    const filled = fillTaskTemplate(shape(), { topic: '  mitosis ', course: 'Biology' })
    expect(filled).toEqual({
      ok: true,
      title: 'Review mitosis for Biology',
      subtasks: ['Re-read the summary', 'Answer the practice questions'],
      used: ['topic', 'course'],
    })
  })

  it('names the missing placeholder instead of saving a half-filled title (rule 2)', () => {
    const filled = fillTaskTemplate(shape(), { topic: 'mitosis' })
    expect(filled.ok).toBe(false)
    if (filled.ok) return
    expect(filled.missing).toEqual(['course'])
    expect(filled.message).toContain('{{course}}')
  })

  it('counts a whitespace-only value as missing', () => {
    const filled = fillTaskTemplate(shape(), { topic: '   ', course: 'Biology' })
    expect(filled.ok).toBe(false)
    if (filled.ok) return
    expect(filled.missing).toEqual(['topic'])
  })

  it('fills a placeholder inside a checklist line', () => {
    const filled = fillTaskTemplate(
      shape({ titlePattern: 'Review {{topic}}', checklist: ['Summarise {{topic}} in 5 lines'] }),
      { topic: 'osmosis' },
    )
    expect(filled.ok).toBe(true)
    if (!filled.ok) return
    expect(filled.subtasks).toEqual(['Summarise osmosis in 5 lines'])
  })

  it('refuses a filled title over the cap rather than truncating it', () => {
    const filled = fillTaskTemplate(shape({ titlePattern: '{{topic}}', checklist: [] }), {
      topic: 'x'.repeat(TASK_TEMPLATE_LIMITS.titlePattern + 5),
    })
    expect(filled.ok).toBe(false)
    if (filled.ok) return
    expect(filled.message).toContain('limit is 500')
  })
})

describe('export and import', () => {
  it('round trips a template without its row identity (rule 6)', () => {
    const file = templateFile(shape())
    expect(file.version).toBe(TASK_TEMPLATE_FILE_VERSION)
    const imported = parseTaskTemplateFile(file)
    expect(imported).toEqual({ ok: true, template: shape() })
  })

  it('refuses a file from a version this build does not read, naming version', () => {
    const imported = parseTaskTemplateFile({ ...templateFile(shape()), version: 99 })
    expect(imported.ok).toBe(false)
    if (imported.ok) return
    expect(imported.issues[0]?.field).toBe('version')
  })

  it('refuses an unknown field in the file and names it (rule 7)', () => {
    const imported = parseTaskTemplateFile({ ...templateFile(shape()), colour: 'red' })
    expect(imported.ok).toBe(false)
    if (imported.ok) return
    expect(imported.issues[0]?.code).toBe('unknown-field')
    expect(imported.issues[0]?.field).toBe('colour')
  })

  it('refuses a file that is not an object', () => {
    const imported = parseTaskTemplateFile('not a template')
    expect(imported.ok).toBe(false)
  })
})

describe('sortTemplatesForPicker', () => {
  it('puts the last used first, never used last, and orders each group by title', () => {
    const sorted = sortTemplatesForPicker([
      { titlePattern: 'B unused', lastUsedAt: null },
      { titlePattern: 'A unused', lastUsedAt: null },
      { titlePattern: 'Old', lastUsedAt: '2026-11-01T10:00:00.000Z' },
      {
        titlePattern: copyCatalog2['syncQueue.kind.create'],
        lastUsedAt: '2026-12-04T10:00:00.000Z',
      },
    ])
    expect(sorted.map((t) => t.titlePattern)).toEqual([
      copyCatalog2['syncQueue.kind.create'],
      'Old',
      'A unused',
      'B unused',
    ])
  })
})
