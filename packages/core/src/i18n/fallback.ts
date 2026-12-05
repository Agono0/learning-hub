/** Learning HUB: locale fallback chain (FMT-005): tag, base language, English. */

export function localeChain(tag: string): string[] {
  const parts = tag.split('-')
  const chain: string[] = []
  const add = (value: string) => {
    if (value && !chain.includes(value)) chain.push(value)
  }
  add(tag)
  add(parts[0]!.toLowerCase())
  add('en')
  return chain
}
