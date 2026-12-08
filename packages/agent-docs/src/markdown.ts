/* Fence-aware Markdown helpers shared by the converter, the generator and the tests. */

export const SITE_URL = 'https://nyxwire.dissidence.ovh'

const FENCE = /^[ \t]*(`{3,}|~{3,})/

export interface Segment {
  readonly code: boolean
  readonly text: string
}

/** Splits Markdown into fenced code blocks and the prose between them, keeping every byte. */
export function splitFences(markdown: string): Segment[] {
  const segments: Segment[] = []
  const lines = markdown.split('\n')
  let prose: string[] = []
  let code: string[] = []
  let marker: string | undefined
  const push = (isCode: boolean, chunk: string[]): void => {
    if (chunk.length > 0) segments.push({ code: isCode, text: chunk.join('\n') })
  }
  for (const line of lines) {
    if (marker === undefined) {
      const open = FENCE.exec(line)
      if (open?.[1] !== undefined) {
        push(false, prose)
        prose = []
        marker = open[1]
        code = [line]
      } else prose.push(line)
    } else {
      code.push(line)
      const close = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(line)
      if (
        close?.[1] !== undefined &&
        close[1][0] === marker[0] &&
        close[1].length >= marker.length
      ) {
        push(true, code)
        code = []
        marker = undefined
      }
    }
  }
  push(marker !== undefined, code)
  push(false, prose)
  // Joining with '\n' restores the original text exactly.
  return segments
}

export function joinSegments(segments: readonly Segment[]): string {
  return segments.map((segment) => segment.text).join('\n')
}

/** Applies `transform` to the prose only, leaving fenced code untouched. */
export function mapProse(markdown: string, transform: (prose: string) => string): string {
  return joinSegments(
    splitFences(markdown).map((segment) =>
      segment.code ? segment : { code: false, text: transform(segment.text) },
    ),
  )
}

/** Markdown with fenced and inline code removed, for checks that must ignore examples. */
export function stripCode(markdown: string): string {
  return splitFences(markdown)
    .filter((segment) => !segment.code)
    .map((segment) => segment.text.replace(/(`+)[\s\S]*?\1/g, ''))
    .join('\n')
}

/** GitHub-style heading slug, the scheme Starlight uses for its anchors. */
export function slugify(heading: string): string {
  return heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-')
}

export interface Heading {
  readonly level: number
  readonly text: string
  readonly slug: string
}

export function headingsOf(markdown: string): Heading[] {
  const headings: Heading[] = []
  for (const segment of splitFences(markdown)) {
    if (segment.code) continue
    for (const match of segment.text.matchAll(/^(#{1,6})[ \t]+(.+?)[ \t]*$/gm)) {
      const text = match[2] ?? ''
      headings.push({ level: match[1]?.length ?? 0, text, slug: slugify(text) })
    }
  }
  return headings
}

export interface Section {
  readonly heading: string
  readonly body: string
}

/** Splits Markdown at headings of `level`: the text before the first one, then each section. */
export function splitSections(markdown: string, level = 2): { intro: string; sections: Section[] } {
  const prefix = `${'#'.repeat(level)} `
  const sections: { heading: string; lines: string[] }[] = []
  const intro: string[] = []
  for (const segment of splitFences(markdown)) {
    const lines = segment.text.split('\n')
    for (const line of lines) {
      const current = sections.at(-1)
      if (!segment.code && line.startsWith(prefix)) {
        sections.push({ heading: line.slice(prefix.length).trim(), lines: [] })
      } else (current?.lines ?? intro).push(line)
    }
  }
  return {
    intro: intro.join('\n').trim(),
    sections: sections.map(({ heading, lines }) => ({ heading, body: lines.join('\n').trim() })),
  }
}

/** Moves every heading up or down by `delta` levels (clamped to 1..6). */
export function shiftHeadings(markdown: string, delta: number): string {
  return mapProse(markdown, (prose) =>
    prose.replace(/^(#{1,6})(?=[ \t])/gm, (hashes) =>
      '#'.repeat(Math.min(6, Math.max(1, hashes.length + delta))),
    ),
  )
}

/** Removes the common leading indentation of the non-blank lines. */
export function dedent(text: string): string {
  const lines = text.split('\n')
  const indents = lines
    .filter((line) => line.trim() !== '')
    .map((line) => /^[ \t]*/.exec(line)?.[0].length ?? 0)
  const min = indents.length === 0 ? 0 : Math.min(...indents)
  return lines.map((line) => line.slice(Math.min(min, line.length))).join('\n')
}

/** Trims blank lines at both ends without touching the indentation of the first line. */
export function trimBlankLines(text: string): string {
  return text.replace(/^(?:[ \t]*\n)+/, '').replace(/(?:\n[ \t]*)+$/, '')
}

/** Strips trailing spaces, keeps one blank line between blocks, and trims the whole. */
export function tidy(markdown: string): string {
  const parts = splitFences(markdown)
    .map((segment) =>
      segment.code
        ? segment.text
        : trimBlankLines(segment.text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n')),
    )
    .filter((part) => part.trim() !== '')
  return `${parts.join('\n\n').trim()}\n`
}

/** A fenced block whose fence is longer than any backtick run inside the code. */
export function fence(code: string, info = ''): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((match) => match[0].length))
  const marker = '`'.repeat(longest + 1)
  return `${marker}${info}\n${code.replace(/\n+$/, '')}\n${marker}`
}

/** Escapes a value for a Markdown table cell. */
export function cell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|')
}

/** Wraps a value in inline code, cell-safe. */
export function code(value: string): string {
  const longest = Math.max(0, ...[...value.matchAll(/`+/g)].map((match) => match[0].length))
  const ticks = '`'.repeat(longest + 1)
  const pad = longest > 0 ? ' ' : ''
  return `${ticks}${pad}${cell(value)}${pad}${ticks}`
}

export function table(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (cells: readonly string[]): string => `| ${cells.join(' | ')} |`
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n')
}

/** The first sentence of the first prose paragraph, with links and emphasis flattened. */
export function firstSentence(markdown: string): string {
  for (const segment of splitFences(markdown)) {
    if (segment.code) continue
    for (const paragraph of segment.text.split(/\n[ \t]*\n/)) {
      const text = paragraph.trim()
      if (text === '' || /^(#|>|\||[-*+] |\d+\. |<|!\[)/.test(text)) continue
      const flat = text
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\s+/g, ' ')
      const sentence = /^(.+?[.!?])(?=\s|$)/.exec(flat)?.[1] ?? flat
      return sentence
    }
  }
  return ''
}

/** Site URL of a docs page id ('vue/index' -> '/vue/', 'foundations/palette' -> '/foundations/palette/') or of a file ('llms.txt'). */
export function routeUrl(route: string, anchor = ''): string {
  const pathname =
    route === 'index'
      ? '/'
      : /\.\w+$/.test(route)
        ? `/${route}`
        : `/${route.replace(/\/?index$/, '')}/`
  return `${SITE_URL}${pathname}${anchor === '' ? '' : `#${anchor}`}`
}
