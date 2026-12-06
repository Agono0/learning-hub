/** One stored row per exercise type, every key-bearing field filled with a marker that must not appear. */
export const KEY = 'KEYMARK'
export const rows: Record<string, Record<string, unknown>> = {
  mcq: {
    type: 'mcq',
    prompt: 'p',
    options: ['a', 'b'],
    answer: 1,
    why: [KEY, KEY],
    explanation: KEY,
  },
  multi: {
    type: 'multi',
    prompt: 'p',
    options: ['a', 'b', 'c'],
    answers: [0, 2],
    explanation: KEY,
  },
  truefalse: { type: 'truefalse', prompt: 'p', answer: true, explanation: KEY },
  numeric: {
    type: 'numeric',
    prompt: 'p',
    answer: 424242,
    tolerance: 0.5,
    relTolerance: 0.1,
    unit: 'm',
    explanation: KEY,
  },
  typein: { type: 'typein', prompt: 'p', answers: [KEY], exact: true },
  cloze: {
    type: 'cloze',
    prompt: 'p',
    text: `The {{${KEY}1|${KEY}2}} sat on the {{${KEY}3}}.`,
    exact: true,
  },
  ordering: { type: 'ordering', prompt: 'p', items: ['first', 'second', 'third', 'fourth'] },
  parsons: {
    type: 'parsons',
    prompt: 'p',
    lines: ['let a = 1', 'let b = 2', 'return a + b'],
    distractors: ['return a - b'],
    language: 'ts',
  },
  matching: {
    type: 'matching',
    prompt: 'p',
    pairs: [
      { left: 'L1', right: 'R1' },
      { left: 'L2', right: 'R2' },
      { left: 'L3', right: 'R3' },
    ],
  },
  categorize: {
    type: 'categorize',
    prompt: 'p',
    categories: [
      { name: 'Fruit', items: ['apple', 'pear'] },
      { name: 'Tool', items: ['saw', 'drill'] },
    ],
  },
  freetext: { type: 'freetext', prompt: 'p', rubric: ['names it'], modelAnswer: KEY },
  code: {
    type: 'code',
    prompt: 'p',
    language: 'ts',
    starter: 'function f() {}',
    solution: KEY,
    tests: [{ call: 'f(1)', expected: 1 }],
  },
}
