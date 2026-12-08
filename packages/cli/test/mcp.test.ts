import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DocsData } from '../src/data.ts'
import { createServer, filterSections } from '../src/mcp.ts'

const { version: vueVersion } = JSON.parse(
  readFileSync(
    path.resolve(import.meta.dirname, '../node_modules/@nyxwire/vue/package.json'),
    'utf8',
  ),
) as { version: string }
const { version: cliVersion } = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, '../package.json'), 'utf8'),
) as { version: string }

let client: Client

beforeAll(async () => {
  const server = createServer(new DocsData(path.resolve(import.meta.dirname, '../dist/data')))
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  client = new Client({ name: 'test', version: '1.0.0' })
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])
})
afterAll(async () => client.close())

async function call(
  name: string,
  args: Record<string, unknown>,
): Promise<CallToolResult & { text: string }> {
  const result = (await client.callTool({ name, arguments: args })) as CallToolResult
  const first = result.content[0]
  return { ...result, text: first?.type === 'text' ? first.text : '' }
}

describe('nyxwire mcp', () => {
  it('lists its tools and tells agents to search first', async () => {
    const { tools } = await client.listTools()
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'get-component',
      'get-component-api',
      'get-docs-page',
      'get-tokens',
      'search-components',
      'search-docs',
    ])
    expect(client.getInstructions()).toMatch(/call search-components or search-docs/)
    expect(client.getInstructions()).toMatch(/read cli\/install\.md with get-docs-page/)
  })

  it('search-components finds NwDialog for "modal" and lists everything without a query', async () => {
    const modal = await call('search-components', { query: 'modal' })
    expect(modal.text.split('\n')[1]).toMatch(
      /^- NwDialog \(vue, @nyxwire\/vue, components\/dialog\.md\)/,
    )
    const css = await call('search-components', { query: 'date picker', package: '@nyxwire/vue' })
    expect(css.text).toMatch(/^- NwDatePicker /m)
    const all = await call('search-components', { package: 'css' })
    expect(all.text).toMatch(/^\d+ components:/)
    expect(all.text).not.toMatch(/\(vue,/)
  })

  it('get-component returns the docs of a component or one of its parts, filtered by section', async () => {
    const dialog = await call('get-component', { name: 'NwDialogTitle' })
    expect(dialog.text.split('\n')[0]).toBe(
      `Source: @nyxwire/vue ${vueVersion}, dist/docs/components/dialog.md`,
    )
    expect(dialog.text).toContain('# NwDialog')
    expect(dialog.text).toContain('### NwDialogTitle')
    const api = await call('get-component', { name: 'NwSelect', sections: ['API'] })
    expect(api.text).toContain('## API')
    expect(api.text).not.toContain('```vue')
    const css = await call('get-component', { name: '.nw-dialog' })
    expect(css.text).toMatch(/dist\/docs\/components\/dialog\.md/)
    expect(css.text).toContain('# .nw-dialog')
    const missing = await call('get-component', { name: 'NwDialog', sections: ['Nope'] })
    expect(missing.isError).toBe(true)
  })

  it('get-component-api returns props, events and slots of a family, as structured content too', async () => {
    const result = await call('get-component-api', { name: 'NwDialog' })
    expect(result.isError).toBeFalsy()
    const structured = result.structuredContent as {
      component: string
      components: { name: string; props: { name: string }[] }[]
    }
    expect(structured.component).toBe('NwDialog')
    const content = structured.components.find((component) => component.name === 'NwDialogContent')
    expect(content?.props.map((prop) => prop.name)).toContain('showClose')
    expect(result.text).toMatch(/- showClose\?: boolean = true/)
    const css = await call('get-component-api', { name: 'nw-btn' })
    expect(css.isError).toBe(true)
    expect(css.text).toMatch(/CSS component/)
  })

  it('search-docs and get-docs-page find and read pages', async () => {
    const search = await call('search-docs', { query: 'tailwind setup' })
    expect(search.text.split('\n')[1]).toMatch(/^- tailwind\/setup\.md: /)
    const list = await call('search-docs', {})
    expect(list.text.match(/foundations\/flavors\.md/g)).toHaveLength(1)
    const page = await call('get-docs-page', {
      path: 'foundations/flavors.md',
      headings: ['Accents'],
    })
    expect(page.text).toContain('# Flavors')
    expect(page.text).toContain('## Accents')
    expect(page.text).not.toContain('## Nested scopes')
    const scoped = await call('get-docs-page', { path: '@nyxwire/vue/dist/docs/composables' })
    expect(scoped.text.split('\n')[0]).toBe(
      `Source: @nyxwire/vue ${vueVersion}, dist/docs/composables.md`,
    )
  })

  it('finds the install guide, and returns it as the install prompt', async () => {
    for (const query of ['install', 'AI setup AGENTS.md MCP server install']) {
      const search = await call('search-docs', { query })
      expect(search.text.split('\n')[1], query).toMatch(/^- cli\/install\.md: /)
    }
    const page = await call('get-docs-page', { path: 'cli/install.md' })
    expect(page.text.split('\n')[0]).toBe(
      `Source: @nyxwire/cli ${cliVersion}, dist/docs/install.md`,
    )
    const guide = readFileSync(
      path.resolve(import.meta.dirname, '../dist/data/cli/install.md'),
      'utf8',
    )
    const { prompts } = await client.listPrompts()
    expect(prompts.map((prompt) => prompt.name)).toEqual(['install'])
    const prompt = await client.getPrompt({ name: 'install' })
    expect(prompt.messages).toEqual([{ role: 'user', content: { type: 'text', text: guide } }])
  })

  it('get-tokens returns roles and colors for one flavor or all', async () => {
    const lumen = await call('get-tokens', { flavor: 'lumen' })
    expect(lumen.text).toMatch(/\| `--nw-primary` \| `indigo` \| `#[0-9a-f]{6}` \|/)
    expect(lumen.text).not.toContain('Nocturne')
    const all = await call('get-tokens', {})
    expect(all.text).toContain(
      '| CSS variable | Palette color | Abyss | Nocturne | Twilight | Lumen |',
    )
    const unknown = await call('get-tokens', { flavor: 'midnight' })
    expect(unknown.isError).toBe(true)
  })

  it('answers an unknown name with an error and the closest matches', async () => {
    const component = await call('get-component', { name: 'NwDialogg' })
    expect(component.isError).toBe(true)
    expect(component.text).toMatch(
      /No Nyxwire component named "NwDialogg"\. Closest matches: NwDialog/,
    )
    const api = await call('get-component-api', { name: 'NwSelekt' })
    expect(api.isError).toBe(true)
    expect(api.text).toContain('NwSelect')
    const page = await call('get-docs-page', { path: 'vue/composable.md' })
    expect(page.isError).toBe(true)
    expect(page.text).toContain('vue/composables.md')
    const pkg = await call('search-docs', { query: 'x', package: 'react' })
    expect(pkg.isError).toBe(true)
  })
})

describe('filterSections', () => {
  it('keeps the title and the matching sections', () => {
    const markdown = '# T\n\nIntro.\n\n## Usage\n\nU.\n\n## API\n\nA.\n'
    expect(filterSections(markdown, ['api'])).toEqual({
      text: '# T\n\n## API\n\nA.',
      missing: [],
      available: ['Usage', 'API'],
    })
  })
})
