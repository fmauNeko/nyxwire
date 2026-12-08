import { describe, expect, it } from 'vitest'
import { filterSections, headingsOf } from '../src/markdown.ts'

const texts = (markdown: string): string[] =>
  headingsOf(markdown.split('\n')).map((heading) => heading.text)

describe('headingsOf', () => {
  it('skips a ## line inside a fence', () => {
    expect(texts('# T\n\n```md\n## Not a section\n```\n\n## Usage\n')).toEqual(['T', 'Usage'])
  })

  it('runs an unclosed fence to the end', () => {
    expect(texts('## Usage\n\n~~~sh\n## Not a section\n')).toEqual(['Usage'])
  })

  it('keeps a longer outer fence open across a shorter inner one', () => {
    const markdown = '## Usage\n\n````md\n```vue\n## Not a section\n```\n````\n\n## API\n'
    expect(texts(markdown)).toEqual(['Usage', 'API'])
  })

  it('reads a last heading without a trailing newline', () => {
    expect(texts('# T\n\n## Usage\n\nU.\n\n## API')).toEqual(['T', 'Usage', 'API'])
  })
})

describe('filterSections', () => {
  it('keeps the title and the matching sections, ignoring headings in examples', () => {
    const markdown =
      '# T\n\nIntro.\n\n## Usage\n\nU.\n\n```md\n## API (an example)\n```\n\n## API\n\nA.\n\n### Props\n\nP.\n'
    expect(filterSections(markdown, ['api'])).toEqual({
      text: '# T\n\n## API\n\nA.\n\n### Props\n\nP.',
      missing: [],
      available: ['Usage', 'API'],
    })
  })

  it('names a last section without a trailing newline', () => {
    expect(filterSections('# T\n\n## Usage\n\nU.\n\n## API', ['api', 'props'])).toEqual({
      text: '# T\n\n## API',
      missing: ['props'],
      available: ['Usage', 'API'],
    })
  })
})
