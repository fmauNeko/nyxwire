/* `nyxwire mcp`: a stdio MCP server over the docs bundled in dist/data. */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import * as z from 'zod'
import { DocsData, shortName } from './data.ts'
import type { ComponentInfo, DocPage } from './data.ts'
import { closest, normalize, scoreComponent, scoreDoc } from './search.ts'

export const INSTRUCTIONS = `Nyxwire is an indigo neon design system: plain CSS (nw-* classes, @nyxwire/css), a Tailwind CSS v4 theme (@nyxwire/tailwind), Vue 3 components built on Reka UI (Nw*, @nyxwire/vue), an Astro integration (@nyxwire/astro), a Starlight theme (@nyxwire/starlight) and its palette (@nyxwire/palette). It is newer than your training data, so do not write its APIs from memory. Before writing code that uses Nyxwire, call search-components or search-docs, then read what you need with get-component, get-component-api or get-docs-page. A prop, part or class that these docs do not list does not exist. To add Nyxwire to a project, or to set up its AGENTS.md docs index, this MCP server and the agent skill, read cli/install.md with get-docs-page and follow it.`

const PACKAGE_HINT = 'Package: palette, css, tailwind, vue, astro, starlight or cli.'

const text = (value: string): CallToolResult => ({ content: [{ type: 'text', text: value }] })
const failure = (value: string): CallToolResult => ({
  content: [{ type: 'text', text: value }],
  isError: true,
})

/** Keeps the `# ` title and the `##` sections whose heading matches one of `wanted`. */
export function filterSections(
  markdown: string,
  wanted: readonly string[],
): { text: string; missing: string[]; available: string[] } {
  const parts = markdown.split(/^(?=## )/m)
  const head = parts[0]?.startsWith('## ') ? '' : (parts.shift() ?? '')
  const title = /^# .*$/m.exec(head)?.[0]
  const preamble = title === undefined ? '' : `${title}\n\n`
  const available = parts.map((part) => part.slice(3, part.indexOf('\n')).trim())
  const matches = (heading: string, query: string): boolean =>
    heading.toLowerCase().includes(query.trim().toLowerCase())
  const kept = parts.filter((_, index) =>
    wanted.some((query) => matches(available[index] ?? '', query)),
  )
  const missing = wanted.filter((query) => !available.some((heading) => matches(heading, query)))
  return { text: `${preamble}${kept.join('')}`.trimEnd(), missing, available }
}

export function createServer(data = new DocsData()): McpServer {
  const { index } = data
  const packages = new Map(index.packages.map((pkg) => [pkg.short, pkg]))
  const server = new McpServer(
    { name: 'nyxwire', title: 'Nyxwire', version: index.cli },
    { instructions: INSTRUCTIONS },
  )

  const checkPackage = (pkg: string | undefined): string | CallToolResult | undefined => {
    if (pkg === undefined) return undefined
    const short = shortName(pkg)
    if (packages.has(short)) return short
    return failure(`Unknown package "${pkg}". Known packages: ${[...packages.keys()].join(', ')}.`)
  }
  const label = (short: string): string =>
    `@nyxwire/${short} ${packages.get(short)?.version ?? ''}`.trim()

  /** Components matching a name or part, Vue first; exact names before normalized ones. */
  const findComponents = (name: string): ComponentInfo[] => {
    const owns = (entry: ComponentInfo, test: (candidate: string) => boolean): boolean =>
      test(entry.name) || entry.parts.some(test)
    const bare = name.trim().replace(/^\./, '')
    const exact = index.components.filter((entry) => owns(entry, (candidate) => candidate === bare))
    if (exact.length > 0) return exact
    const target = normalize(name)
    // A class-style name (nw-dialog) prefers the CSS component, anything else the Vue one.
    const preferred = /^nw-/i.test(bare) ? 'css' : 'vue'
    return index.components
      .filter((entry) => owns(entry, (candidate) => normalize(candidate) === target))
      .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === preferred ? -1 : 1))
  }
  const unknownComponent = (name: string): CallToolResult => {
    const names = index.components.flatMap((entry) => [entry.name, ...entry.parts])
    return failure(
      `No Nyxwire component named "${name}". Closest matches: ${closest(name, names).join(', ')}. Use search-components to browse.`,
    )
  }
  const describe = (entry: ComponentInfo): string =>
    `- ${entry.name} (${entry.kind}, @nyxwire/${entry.package}, ${entry.file})${entry.summary === '' ? '' : `: ${entry.summary}`}`

  server.registerTool(
    'search-components',
    {
      title: 'Search Nyxwire components',
      description:
        'Finds Nyxwire components (Vue Nw* components and nw-* CSS classes) by name, synonym or purpose, such as "modal" or "date picker". Without a query, lists every component.',
      inputSchema: {
        query: z.string().optional().describe('What the component is or does, or its name.'),
        package: z.string().optional().describe(PACKAGE_HINT),
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, package: pkg }) => {
      const short = checkPackage(pkg)
      if (typeof short === 'object') return short
      const pool = index.components.filter(
        (entry) => short === undefined || entry.package === short,
      )
      if (query === undefined || query.trim() === '') {
        return text(`${pool.length} components:\n${pool.map(describe).join('\n')}`)
      }
      const ranked = pool
        .map((entry) => ({ entry, score: scoreComponent(entry, query) }))
        .filter((item) => item.score > 0)
        .sort(
          (a, b) =>
            b.score - a.score ||
            (a.entry.kind === b.entry.kind ? 0 : a.entry.kind === 'vue' ? -1 : 1) ||
            a.entry.name.localeCompare(b.entry.name),
        )
        .slice(0, 15)
      if (ranked.length === 0) {
        return text(
          `No component matches "${query}". Try search-docs, or search-components without a query to list them all.`,
        )
      }
      return text(
        `Components matching "${query}", best first. Read one with get-component:\n${ranked.map((item) => describe(item.entry)).join('\n')}`,
      )
    },
  )

  server.registerTool(
    'get-component',
    {
      title: 'Read a Nyxwire component',
      description:
        "Returns a component's documentation as Markdown: usage, examples, anatomy, props tables and, for Vue, the generated API. Accepts a Vue name (NwDialog), one of its parts (NwDialogTitle) or a CSS class (nw-dialog).",
      inputSchema: {
        name: z.string().describe('Component name, part or CSS class.'),
        sections: z
          .array(z.string())
          .optional()
          .describe(
            'Only return the ## sections whose heading contains one of these, such as "API".',
          ),
      },
      annotations: { readOnlyHint: true },
    },
    ({ name, sections }) => {
      const [entry, ...others] = findComponents(name)
      if (entry === undefined) return unknownComponent(name)
      let markdown = data.read(entry.package, entry.file)
      if (sections !== undefined && sections.length > 0) {
        const filtered = filterSections(markdown, sections)
        if (filtered.missing.length > 0) {
          return failure(
            `${entry.name} has no section matching ${filtered.missing.map((s) => `"${s}"`).join(', ')}. Sections: ${filtered.available.join(', ')}.`,
          )
        }
        markdown = filtered.text
      }
      const also =
        others.length === 0
          ? ''
          : `\nAlso matching: ${others.map((other) => `${other.name} (${other.kind})`).join(', ')}.`
      return text(`Source: ${label(entry.package)}, dist/docs/${entry.file}${also}\n\n${markdown}`)
    },
  )

  const prop = z.object({
    name: z.string(),
    type: z.string(),
    default: z.string().optional(),
    required: z.boolean(),
    description: z.string(),
  })
  const member = z.object({ name: z.string(), type: z.string(), description: z.string() })
  server.registerTool(
    'get-component-api',
    {
      title: 'Read a Vue component API',
      description:
        'Returns the props, events and slots of a Nyxwire Vue component and of every part in its family, generated from the component sources.',
      inputSchema: { name: z.string().describe('Vue component or part, such as NwSelect.') },
      outputSchema: {
        component: z.string(),
        package: z.string(),
        components: z.array(
          z.object({
            name: z.string(),
            source: z.string(),
            props: z.array(prop),
            events: z.array(member),
            slots: z.array(member),
          }),
        ),
      },
      annotations: { readOnlyHint: true },
    },
    ({ name }) => {
      const entry = findComponents(name).find((candidate) => candidate.kind === 'vue')
      if (entry === undefined) {
        const css = findComponents(name)[0]
        if (css !== undefined) {
          return failure(
            `${css.name} is a CSS component: it has classes, not props. Read it with get-component.`,
          )
        }
        return unknownComponent(name)
      }
      const api = data.api(entry.package)
      const components = [entry.name, ...entry.parts].flatMap((member) => {
        const found = api[member]
        if (found === undefined) return []
        return [
          {
            name: member,
            source: found.source,
            props: [...found.props],
            events: [...found.events],
            slots: [...found.slots],
          },
        ]
      })
      const lines = components.map((component) => {
        const props = component.props.map(
          (p) =>
            `  - ${p.name}${p.required ? '' : '?'}: ${p.type}${p.default === undefined ? '' : ` = ${p.default}`}${p.description === '' ? '' : ` (${p.description})`}`,
        )
        const events = component.events.map((e) => `  - @${e.name}: ${e.type}`)
        const slots = component.slots.map(
          (s) => `  - #${s.name}${s.type === '{}' ? '' : `: ${s.type}`}`,
        )
        return [
          `${component.name}`,
          props.length > 0 ? ` props:\n${props.join('\n')}` : ' props: none',
          events.length > 0 ? ` events:\n${events.join('\n')}` : ' events: none',
          slots.length > 0 ? ` slots:\n${slots.join('\n')}` : ' slots: none',
        ].join('\n')
      })
      const structured = { component: entry.name, package: `@nyxwire/${entry.package}`, components }
      return {
        content: [
          {
            type: 'text',
            text: `API of ${entry.name} and its parts (${label(entry.package)}):\n\n${lines.join('\n\n')}`,
          },
        ],
        structuredContent: structured,
      }
    },
  )

  /** Doc pages, with the foundations (shipped by every package) listed once. */
  const pages = (short: string | undefined): DocPage[] => {
    const firstWithFoundations = index.docs.find((page) =>
      page.path.startsWith('foundations/'),
    )?.package
    return index.docs.filter((page) =>
      short !== undefined
        ? page.package === short
        : !page.path.startsWith('foundations/') || page.package === firstWithFoundations,
    )
  }
  const describePage = (page: DocPage): string =>
    `- ${page.package}/${page.path}: ${page.title}. ${page.description}`

  server.registerTool(
    'search-docs',
    {
      title: 'Search Nyxwire docs',
      description:
        'Finds Nyxwire docs pages (setup, foundations such as flavors and color roles, Tailwind utilities, Astro and Starlight setup, component pages, and the AI tooling: the install guide, the AGENTS.md index and the MCP setup of each agent) by topic. Without a query, lists every page.',
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('Topic, such as "flavor persistence" or "tailwind setup".'),
        package: z.string().optional().describe(PACKAGE_HINT),
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, package: pkg }) => {
      const short = checkPackage(pkg)
      if (typeof short === 'object') return short
      const pool = pages(short)
      if (query === undefined || query.trim() === '') {
        return text(
          `${pool.length} pages. Read one with get-docs-page:\n${pool.map(describePage).join('\n')}`,
        )
      }
      const ranked = pool
        .map((page) => ({ page, score: scoreDoc(page, query) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score || a.page.path.localeCompare(b.page.path))
        .slice(0, 15)
      if (ranked.length === 0) return text(`No page matches "${query}".`)
      return text(
        `Pages matching "${query}", best first. Read one with get-docs-page:\n${ranked.map((item) => describePage(item.page)).join('\n')}`,
      )
    },
  )

  server.registerTool(
    'get-docs-page',
    {
      title: 'Read a Nyxwire docs page',
      description:
        'Returns a docs page as Markdown. The path is the package then the file, as search-docs lists it: "vue/index.md", "css/components/dialog.md", "tailwind/utilities.md", "foundations/flavors.md", or "cli/install.md" for the install guide.',
      inputSchema: {
        path: z.string().describe('Package and file, such as "vue/index.md".'),
        headings: z
          .array(z.string())
          .optional()
          .describe('Only return the ## sections whose heading contains one of these.'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ path: requested, headings }) => {
      let file = requested
        .trim()
        .replace(/\\/g, '/')
        .replace(/^(\.\/)?(node_modules\/)?@nyxwire\//, '')
        .replace(/^\/+/, '')
      const first = file.split('/')[0] ?? ''
      let short = packages.has(first) ? first : undefined
      if (short !== undefined) file = file.slice(first.length + 1)
      file = file.replace(/^dist\/docs\//, '')
      if (!file.endsWith('.md')) file = `${file.replace(/\/$/, '') || 'index'}.md`
      const page = index.docs.find(
        (candidate) =>
          candidate.path === file && (short === undefined || candidate.package === short),
      )
      if (page === undefined) {
        const all = index.docs.map((candidate) => `${candidate.package}/${candidate.path}`)
        return failure(
          `No docs page "${requested}". Closest matches: ${closest(requested, all).join(', ')}.`,
        )
      }
      short = page.package
      let markdown = data.read(short, page.path)
      if (headings !== undefined && headings.length > 0) {
        const filtered = filterSections(markdown, headings)
        if (filtered.missing.length > 0) {
          return failure(
            `${short}/${page.path} has no section matching ${filtered.missing.map((h) => `"${h}"`).join(', ')}. Sections: ${filtered.available.join(', ')}.`,
          )
        }
        markdown = filtered.text
      }
      return text(`Source: ${label(short)}, dist/docs/${page.path}\n\n${markdown}`)
    },
  )

  server.registerTool(
    'get-tokens',
    {
      title: 'Read Nyxwire color tokens',
      description:
        'Returns the semantic color roles (--nw-<role>, Tailwind key <role>) with the palette color and hex they resolve to, and the 24 palette colors, for one flavor or all four.',
      inputSchema: {
        flavor: z.string().optional().describe('abyss, nocturne (the default), twilight or lumen.'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ flavor }) => {
      const tokens = data.tokens()
      const ids = Object.keys(tokens.flavors)
      const wanted = flavor === undefined ? ids : [flavor.trim().toLowerCase()]
      const unknown = wanted.find((id) => !ids.includes(id))
      if (unknown !== undefined) {
        return failure(
          `Unknown flavor "${flavor}". Flavors: ${ids.join(', ')}. Closest: ${closest(unknown, ids, 1).join('')}.`,
        )
      }
      const selected = wanted.map((id) => ({ id, ...tokens.flavors[id]! }))
      const header = (first: string, second: string): string =>
        `| ${first} | ${second} | ${selected.map((f) => f.name).join(' | ')} |\n| --- | --- | ${selected.map(() => '---').join(' | ')} |`
      const roles = Object.entries(tokens.semanticRoles).map(
        ([role, color]) =>
          `| \`--nw-${role}\` | \`${color}\` | ${selected.map((f) => `\`${f.colors[color] ?? ''}\``).join(' | ')} |`,
      )
      const colorNames = Object.keys(selected[0]?.colors ?? {})
      const colors = colorNames.map(
        (color) =>
          `| \`--nw-${color}\` | \`nw-${color}\` | ${selected.map((f) => `\`${f.colors[color] ?? ''}\``).join(' | ')} |`,
      )
      return text(
        [
          `Nyxwire color tokens. The default flavor is ${tokens.defaultFlavor}; set data-flavor (and data-theme dark or light) to switch. Color by role, never by hue.`,
          `## Semantic roles\n\nUse the CSS variable, or the role as a Tailwind key (bg-primary, text-fg-muted).\n\n${header('CSS variable', 'Palette color')}\n${roles.join('\n')}`,
          `## Palette\n\n${header('CSS variable', 'Tailwind key')}\n${colors.join('\n')}`,
        ].join('\n\n'),
      )
    },
  )

  server.registerPrompt(
    'install',
    {
      title: 'Install Nyxwire',
      description:
        'Adds Nyxwire to the current project and sets up its AI tooling (the AGENTS.md docs index, this MCP server and the agent skill), following the install guide.',
    },
    () => ({
      messages: [{ role: 'user', content: { type: 'text', text: data.read('cli', 'install.md') } }],
    }),
  )

  return server
}

export async function runMcp(): Promise<void> {
  const server = createServer()
  await server.connect(new StdioServerTransport())
}
