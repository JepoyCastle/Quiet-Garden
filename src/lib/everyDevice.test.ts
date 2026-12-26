import { describe, expect, it } from 'vitest'

/**
 * These all work on a new phone, so nothing seems wrong while building. On the oldest phones in
 * vite.config.ts they left the garden empty: a browser drops every line it cannot read.
 */
const TOO_NEW: [what: string, sign: RegExp, instead: string][] = [
  ['container units', /\dcq(w|h|i|b|min|max)\b/, 'Use --view-w, --view-h or --part.'],
  ['new window units', /\d[dsl]v(w|h|i|b)\b|\bh-[dsl]vh\b/, 'Use --window-h or .whole-window.'],
  ['ready-made timeouts', /AbortSignal\.(timeout|any)\(/, 'Use an AbortController.'],
]

const files = Object.entries(
  import.meta.glob<string>(['../**/*.{css,ts,tsx}', '!../**/*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
)

/** Without comments, and without what only counts for browsers that say they can read it. */
function plainPart(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@supports \([^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
}

describe('a phone that no longer gets a new browser', () => {
  it.each(TOO_NEW)('can do without %s', (_what, sign, instead) => {
    expect(files.length).toBeGreaterThan(100)
    expect(files.filter(([, code]) => code === '')).toEqual([])
    const using = files.filter(([, code]) => sign.test(plainPart(code))).map(([file]) => file)
    expect(using, instead).toEqual([])
  })
})

describe('a phone that turns the light colours of a website black', () => {
  it('still shows the garden through the light of every hour', () => {
    const [, sheet = ''] = files.find(([file]) => file.endsWith('/GardenPlot.css')) ?? []
    const tints = [...plainPart(sheet).matchAll(/--tint: ([^;]+);/g)].map(([, tint = '']) => tint)
    const opacity = tints.map((tint) => Number(/^rgb\([\d ]+ \/ ([\d.]+)\)$/.exec(tint)?.[1] ?? 1))
    expect(tints).toHaveLength(4)
    expect(Math.max(...opacity)).toBeLessThan(0.5)
  })
})
