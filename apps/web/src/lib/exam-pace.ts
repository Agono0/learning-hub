/** One plain line on pace: seconds per question, with a nudge when it is very tight or very loose. */
export function paceHint(questions: number, minutes: number): string {
  if (!(questions > 0) || !(minutes > 0)) return ''
  const per = Math.round((minutes * 60) / questions)
  const base = `About ${per} seconds per question.`
  if (per < 45) return `${base} That is tight for written answers.`
  if (per > 300)
    return `${base} Plenty of time; a shorter limit would feel more like the real exam.`
  return base
}
