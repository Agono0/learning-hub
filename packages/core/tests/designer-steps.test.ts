import { describe, expect, it } from 'vitest'
import {
  insertStep,
  newSteps,
  removeStep,
  setStepText,
  stepPrintLines,
  stepsView,
  toggleStepDone,
} from '../src/blocks/steps'

const numbered = () => {
  let steps = newSteps()
  steps = setStepText(steps, 0, 'Open the door')
  steps = insertStep(steps, 1)
  steps = setStepText(steps, 1, 'Walk in')
  steps = insertStep(steps, 2)
  steps = setStepText(steps, 2, 'Close it')
  return steps
}

describe('a block that holds a list of steps (DSG-15100)', () => {
  it('starts with one empty step, never five', () => {
    expect(newSteps()).toEqual([{ text: '', done: false }])
  })

  it('numbers the steps from one by their place', () => {
    expect(stepsView(numbered(), 'en').steps.map((step) => step.number)).toEqual(['1', '2', '3'])
  })

  it('renumbers after a step is added in the middle and leaves no gap', () => {
    const steps = insertStep(numbered(), 1)
    expect(stepsView(steps, 'en').steps.map((step) => step.number)).toEqual(['1', '2', '3', '4'])
    expect(steps[1].text).toBe('')
  })

  it('renumbers after a step is removed and keeps no removed number', () => {
    const steps = removeStep(numbered(), 1)
    expect(stepsView(steps, 'en').steps.map((step) => step.number)).toEqual(['1', '2'])
    expect(steps.map((step) => step.text)).toEqual(['Open the door', 'Close it'])
  })

  it('never nests and says nothing about a one step list', () => {
    const view = stepsView(newSteps(), 'en')
    expect(view.nested).toBe(false)
    expect(view.notice).toBeNull()
    expect(view.counted).toBe(false)
  })
})

describe('a step the person marks as done (DSG-15101)', () => {
  it('keeps its number and its place', () => {
    const steps = toggleStepDone(numbered(), 1)
    const view = stepsView(steps, 'en')
    expect(view.steps[1].done).toBe(true)
    expect(view.steps[1].number).toBe('2')
    expect(steps.map((step) => step.text)).toEqual(['Open the door', 'Walk in', 'Close it'])
  })

  it('keeps the mark when the page is opened again', () => {
    const steps = toggleStepDone(numbered(), 0)
    expect(steps[0].done).toBe(true)
    expect(toggleStepDone(steps, 0)[0].done).toBe(false)
  })
})

describe('a step whose text runs long (DSG-15102)', () => {
  it('lines the wrapped text up after the number and never shrinks it', () => {
    const steps = setStepText(newSteps(), 0, 'A step long enough to wrap over more than one line')
    const view = stepsView(steps, 'en')
    expect(view.steps[0].hangingIndent).toBe(true)
    expect(view.steps[0].shrink).toBe(false)
  })

  it('keeps an empty step and its height', () => {
    expect(stepsView(newSteps(), 'en').steps[0].keepsHeight).toBe(true)
  })
})

describe('a steps block in a printout (DSG-15103)', () => {
  it('keeps the numbers and the done marks and leaves an empty step out', () => {
    let steps = numbered()
    steps = toggleStepDone(steps, 0)
    steps = insertStep(steps, 1)
    const lines = stepPrintLines(steps, 'en')
    expect(lines.map((line) => line.number)).toEqual(['1', '3', '4'])
    expect(lines[0].done).toBe(true)
  })

  it('prints the numbers in the page digits', () => {
    expect(stepPrintLines(numbered(), 'ar', 'arab')[0].number).toBe('١')
  })
})
