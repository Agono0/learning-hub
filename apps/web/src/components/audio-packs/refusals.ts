/**
 * Turns the 422 detail the submit route returns into the lines the screen prints: each review
 * refusal as it came (a catalog key plus parameters) and each update-rule refusal as its own key.
 */
export interface RefusalLine {
  key: string
  params: Record<string, string | number>
}

export interface SubmitDetail {
  refusals?: RefusalLine[]
  changeRefusals?: string[]
}

export function describeRefusals(detail: SubmitDetail | undefined): RefusalLine[] {
  const lines: RefusalLine[] = [...(detail?.refusals ?? [])]
  for (const code of detail?.changeRefusals ?? []) {
    lines.push({ key: `audioPacks.change.${code}`, params: {} })
  }
  return lines
}
