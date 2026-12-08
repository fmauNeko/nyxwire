/* Markdown structure shared by the MCP tools and the build's docs index: headings outside fenced code. */

export interface Heading {
  readonly level: number
  readonly text: string
  readonly line: number
}

/** Level 1 to 3 headings outside fenced code. A fence closes on a bare run of its character at least as long; an unclosed one runs to the end. */
export function headingsOf(lines: readonly string[]): Heading[] {
  const headings: Heading[] = []
  let fence: string | undefined
  for (const [line, value] of lines.entries()) {
    const marker = /^[ \t]*(`{3,}|~{3,})/.exec(value)?.[1]
    if (fence !== undefined) {
      const closes =
        marker !== undefined &&
        marker[0] === fence[0] &&
        marker.length >= fence.length &&
        value.trim() === marker
      if (closes) fence = undefined
      continue
    }
    if (marker !== undefined) {
      fence = marker
      continue
    }
    const [, hashes, text] = /^(#{1,3})[ \t]+(.+?)\s*$/.exec(value) ?? []
    if (hashes !== undefined && text !== undefined) {
      headings.push({ level: hashes.length, text, line })
    }
  }
  return headings
}

/** Keeps the `# ` title and the `##` sections whose heading contains one of `wanted`, subsections included. */
export function filterSections(
  markdown: string,
  wanted: readonly string[],
): { text: string; missing: string[]; available: string[] } {
  const lines = markdown.split('\n')
  const headings = headingsOf(lines)
  const sections = headings.filter((heading) => heading.level === 2)
  const title = headings.find((heading) => heading.level === 1)
  const available = sections.map((section) => section.text)
  const matches = (heading: string, query: string): boolean =>
    heading.toLowerCase().includes(query.trim().toLowerCase())
  const kept = sections.flatMap((section, index) =>
    wanted.some((query) => matches(section.text, query))
      ? lines.slice(section.line, sections[index + 1]?.line)
      : [],
  )
  const missing = wanted.filter((query) => !available.some((heading) => matches(heading, query)))
  const preamble = title === undefined ? [] : [`# ${title.text}`, '']
  return { text: [...preamble, ...kept].join('\n').trimEnd(), missing, available }
}
