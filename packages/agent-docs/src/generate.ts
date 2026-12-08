/* Builds a package's dist/docs: version-matched Markdown for coding agents, converted from the
   docs site's MDX, with a manifest the CLI bundles. See the README of @nyxwire/cli for the
   consumers, and packages/css/skills/nyxwire/SKILL.md for the layout agents are told about. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  firstSentence,
  headingsOf,
  mapProse,
  routeUrl,
  shiftHeadings,
  slugify,
  splitSections,
  tidy,
} from './markdown.ts'
import { convertMdx } from './mdx.ts'
import type { ConvertedPage, WidgetRenderer } from './mdx.ts'
import { collectVueExports, readComponentApis, renderApi } from './vue-api.ts'
import type { ComponentApi } from './vue-api.ts'
import { createWidgets, loadMerge, loadPalette, repoRoot } from './widgets.ts'

export interface DocFile {
  /** Path inside dist/docs, with forward slashes. */
  readonly path: string
  readonly title: string
  readonly description: string
  content: string
  /** Docs page this file comes from, for link resolution. */
  readonly route?: string
  /** Whether the file holds the page itself (its intro), not just one of its sections. */
  readonly whole: boolean
}

export interface ComponentEntry {
  readonly name: string
  readonly file: string
  readonly kind: 'vue' | 'css'
  readonly parts: readonly string[]
  readonly aliases: readonly string[]
  readonly summary: string
}

export interface Manifest {
  readonly name: string
  readonly version: string
  readonly files: readonly { path: string; title: string; description: string }[]
  readonly components?: readonly ComponentEntry[]
}

export const FOUNDATIONS = [
  'accessibility',
  'color-roles',
  'effects-motion',
  'flavors',
  'icons',
  'palette',
  'spacing-elevation',
  'typography',
] as const

const VUE_PAGES = ['actions', 'color', 'datetime', 'forms', 'navigation', 'overlays', 'selection']
const CSS_PAGES = [
  'data-display',
  'feedback',
  'forms',
  'layout-typography',
  'navigation',
  'overlays',
  'surfaces',
]
/** css-components sections that describe the page, not one component. */
const CSS_PAGE_SECTIONS = new Set(['Accessibility', 'Native behaviors', 'Notes'])
/** Component sections whose first name is not the one agents look for. */
const FILE_ROOT: Readonly<Record<string, string>> = { 'NwLabel + NwInput': 'NwInput' }
/** Exports documented outside any component section, and the root whose file they join. */
const EXPORT_HOME: Readonly<Record<string, string>> = {
  // vue/index, "Flavors in Vue": the picker is the provider's companion.
  NwFlavorSelect: 'NwProvider',
}

/** Words agents use for a component, by file slug, so `search-components` finds it. */
const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  accordion: ['collapse', 'expander', 'disclosure', 'faq'],
  alert: ['callout', 'banner', 'notice', 'message'],
  'alert-dialog': ['confirm', 'confirmation', 'modal'],
  autocomplete: ['typeahead', 'suggest', 'search input'],
  avatar: ['profile picture', 'user image'],
  badge: ['pill', 'tag', 'label', 'status'],
  breadcrumb: ['breadcrumbs', 'trail'],
  breadcrumbs: ['breadcrumb', 'trail'],
  button: ['btn', 'cta', 'action'],
  calendar: ['date grid', 'month view'],
  card: ['panel', 'tile', 'box'],
  checkbox: ['tick', 'check'],
  chip: ['tag', 'pill', 'token'],
  code: ['code block', 'pre', 'snippet'],
  'code-and-pre': ['code block', 'snippet'],
  collapsible: ['disclosure', 'expander', 'details'],
  'color-picker': ['colour picker', 'color chooser'],
  combobox: ['autocomplete', 'typeahead', 'searchable select'],
  'command-palette': ['cmdk', 'command menu', 'spotlight', 'quick search'],
  'context-menu': ['right-click menu'],
  'data-table': ['datagrid', 'sortable table', 'grid'],
  'date-field': ['date input'],
  'date-picker': ['datepicker', 'date input'],
  dialog: ['modal', 'lightbox', 'popup window'],
  divider: ['separator', 'hr', 'rule'],
  drawer: ['bottom sheet', 'tray'],
  'dropdown-menu': ['menu', 'dropdown', 'actions menu', 'kebab menu'],
  editable: ['inline edit', 'click to edit'],
  empty: ['empty state', 'zero state', 'no data'],
  field: ['form field', 'form control', 'label', 'error message'],
  'hover-card': ['preview card', 'hovercard'],
  hud: ['hud panel', 'heads-up display'],
  'hud-panel': ['hud', 'heads-up display'],
  'icon-button': ['icon only button'],
  input: ['text field', 'textbox', 'text input', 'label'],
  'input-group': ['addon', 'prefix', 'suffix'],
  kbd: ['keyboard', 'shortcut', 'hotkey'],
  'key-hint': ['shortcut', 'hotkey'],
  layout: ['app shell', 'page layout'],
  link: ['anchor', 'hyperlink'],
  list: ['item list'],
  listbox: ['list selection', 'option list'],
  menu: ['dropdown menu', 'context menu'],
  menubar: ['app menu', 'menu bar'],
  meter: ['gauge', 'level'],
  navbar: ['header', 'top bar', 'app bar'],
  'navigation-menu': ['mega menu', 'site nav'],
  'number-field': ['number input', 'spinbutton'],
  pagination: ['pager', 'page numbers'],
  'pin-input': ['otp', 'one-time code', 'verification code'],
  popover: ['popup', 'flyout'],
  progress: ['progress bar', 'loading bar'],
  provider: ['theme provider', 'context', 'root'],
  'radio-group': ['radio', 'radio buttons'],
  rating: ['stars', 'score'],
  'scroll-area': ['scrollbar', 'scroll container'],
  select: ['dropdown', 'picker', 'option'],
  separator: ['divider', 'hr', 'rule'],
  sheet: ['side panel', 'offcanvas', 'slide-over', 'drawer'],
  sidenav: ['sidebar', 'side navigation'],
  skeleton: ['placeholder', 'shimmer', 'loading'],
  slider: ['range', 'range input'],
  spinner: ['loader', 'loading', 'busy'],
  'splitter-group': ['resizable panels', 'split pane', 'splitter'],
  stat: ['kpi', 'metric', 'statistic'],
  steps: ['stepper', 'wizard'],
  stepper: ['wizard', 'steps', 'progress steps'],
  switch: ['toggle', 'on off'],
  table: ['grid', 'data grid'],
  tabs: ['tab bar', 'tab list'],
  'tag-group': ['tags', 'tag list'],
  'tags-input': ['tag input', 'chips input', 'multi value input'],
  textarea: ['multiline', 'text area'],
  'time-field': ['time input', 'time picker'],
  toast: ['snackbar', 'notification', 'toaster'],
  toaster: ['toast', 'snackbar', 'notification'],
  toggle: ['toggle button', 'pressed button'],
  toolbar: ['action bar', 'button bar'],
  tooltip: ['hint', 'title', 'tip'],
  tree: ['tree view', 'file tree'],
}

interface PackagePlan {
  /** Label of the getting-started/installation tab with this package's setup. */
  readonly installTab?: string
  /** Install steps for a package the installation page has no tab for. */
  readonly install?: string
  /** Page whose intro and sections open index.md, and the sections to keep (all by default). */
  readonly overview?: { readonly route: string; readonly sections?: readonly string[] }
  readonly conventions?: string
  /** Whole pages copied as files, beside the foundations. */
  readonly pages?: Readonly<Record<string, string>>
  /** Hand-written Markdown files by output path, relative to the package directory. */
  readonly markdown?: Readonly<Record<string, string>>
  /** Whether the package ships the foundations pages (by default it does). */
  readonly foundations?: boolean
  readonly split?: 'vue' | 'css'
}

const PLANS: Readonly<Record<string, PackagePlan>> = {
  palette: {
    install: 'Install the package:\n\n```sh\npnpm add @nyxwire/palette\n```',
    overview: { route: 'foundations/palette', sections: ['Use the values'] },
    conventions: [
      '- The names are the API: 24 colors per flavor, twelve neutrals (`crust` to `text`) and twelve accents (`indigo` to `steel`). Values are tuned per flavor; hex is canonical.',
      '- Flavors are `abyss`, `nocturne` (the default) and `twilight`, which are dark, and `lumen`, which is light.',
      '- Components color by semantic role (`primary`, `danger`, ...) through `semanticRoles`, not by raw color: see [foundations/color-roles.md](foundations/color-roles.md).',
      '- No color library is needed at runtime. CSS custom properties are `--nw-<color>`, with `--nw-<color>-rgb` channels for alpha.',
    ].join('\n'),
  },
  css: {
    installTab: 'CSS only',
    overview: { route: 'css-components/index' },
    split: 'css',
  },
  tailwind: {
    installTab: 'Tailwind',
    conventions: [
      '- Import `tailwindcss`, then `@nyxwire/tailwind`. The theme maps Tailwind keys to Nyxwire variables, so flavors switch at runtime without rebuilding.',
      '- Prefer semantic keys (`bg-canvas`, `text-fg`, `bg-primary`, `text-on-primary`, `border-line`) over raw palette keys (`nw-indigo`).',
      '- Motif utilities: `cut`, `wire`, `glow-*`, `text-glow`, `glass`, `scanlines`, `grid-bg`. See [utilities.md](utilities.md).',
      "- Merge classes with `cn()` from `@nyxwire/tailwind/merge`: it knows the theme's custom utilities. See [merging.md](merging.md).",
    ].join('\n'),
    pages: {
      'tailwind/setup': 'setup.md',
      'tailwind/theme-reference': 'theme-reference.md',
      'tailwind/utilities': 'utilities.md',
      'tailwind/merging': 'merging.md',
    },
  },
  vue: {
    overview: { route: 'vue/index' },
    split: 'vue',
  },
  astro: {
    installTab: 'Astro',
    conventions: [
      '- Register `nyxwire()` from `@nyxwire/astro` in `integrations`: it injects the flavor script into every page head (no flash of the wrong flavor) and imports `@nyxwire/css`.',
      '- Components are imported from `@nyxwire/astro/components/<Name>.astro`: `Layout`, `FlavorSelect` and `FlavorScript`. With the integration, never add `FlavorScript` yourself.',
      "- The runtime shares the `nyxwire-flavor` storage key and the `nyxwire:flavor` event with Vue's `useFlavor`. Vue islands go inside `NwProvider`.",
    ].join('\n'),
    pages: {
      'astro/integration': 'integration.md',
      'astro/components': 'components.md',
      'astro/vue-islands': 'vue-islands.md',
    },
  },
  starlight: {
    installTab: 'Starlight',
    conventions: [
      '- Add `nyxwireStarlight()` from `@nyxwire/starlight` to the `plugins` of `starlight({ ... })`: it themes every surface, replaces the theme picker with a flavor picker and generates code themes from the palette.',
      "- Do not add `@nyxwire/astro`'s integration as well: the plugin brings the flavor runtime.",
      "- Markdown content keeps Starlight's own components (asides, tabs, cards); see [kitchen-sink.md](kitchen-sink.md).",
    ].join('\n'),
    pages: {
      'starlight/setup': 'setup.md',
      'starlight/kitchen-sink': 'kitchen-sink.md',
    },
  },
  // The AI tooling pages, and the install guide, which the site also serves at /install.md.
  cli: {
    overview: { route: 'getting-started/ai' },
    pages: { 'getting-started/mcp': 'mcp.md' },
    markdown: { 'install.md': 'docs/install.md' },
    foundations: false,
  },
}

export interface GenerateOptions {
  /** Root of the docs content collection. */
  readonly docsDir?: string
  /** Output directory; defaults to `<packageDir>/dist/docs`. */
  readonly outDir?: string
  readonly widgets?: WidgetRenderer
  /** Reads the Vue API; defaults to vue-component-meta on the package sources. */
  readonly readApis?: (exports: ReadonlyMap<string, string>) => Map<string, ComponentApi>
}

export interface GenerateResult {
  readonly manifest: Manifest
  readonly files: readonly DocFile[]
  readonly outDir: string
  readonly bytes: number
}

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

export async function generate(
  packageDir: string,
  options: GenerateOptions = {},
): Promise<GenerateResult> {
  const pkg = JSON.parse(readFileSync(path.join(packageDir, 'package.json'), 'utf8')) as {
    name: string
    version: string
    description: string
  }
  const short = pkg.name.replace(/^@nyxwire\//, '')
  const plan = PLANS[short]
  if (plan === undefined) throw new Error(`agent-docs: no plan for ${pkg.name}`)
  const docsDir = options.docsDir ?? path.join(repoRoot, 'apps/docs/src/content/docs')
  const outDir = options.outDir ?? path.join(packageDir, 'dist/docs')
  const widgets =
    options.widgets ??
    createWidgets({
      palette: await loadPalette(),
      ...(short === 'tailwind' ? { cn: await loadMerge() } : {}),
    })

  const pages = new Map<string, ConvertedPage>()
  const page = (route: string): ConvertedPage => {
    let converted = pages.get(route)
    if (converted === undefined) {
      const file = path.join(docsDir, `${route}.mdx`)
      converted = convertMdx(readFileSync(file, 'utf8'), { file, route, widgets })
      pages.set(route, converted)
    }
    return converted
  }
  const files: DocFile[] = []
  const wholePage = (route: string, outPath: string): void => {
    const { title, description, body } = page(route)
    files.push({
      path: outPath,
      title,
      description,
      content: `# ${title}\n\n> ${description}\n\n${body}`,
      route,
      whole: true,
    })
  }

  if (plan.foundations !== false) {
    for (const slug of FOUNDATIONS) wholePage(`foundations/${slug}`, `foundations/${slug}.md`)
  }
  for (const [route, outPath] of Object.entries(plan.pages ?? {})) wholePage(route, outPath)
  for (const [outPath, source] of Object.entries(plan.markdown ?? {})) {
    files.push(markdownFile(outPath, readFileSync(path.join(packageDir, source), 'utf8')))
  }

  let components: ComponentEntry[] | undefined
  let api: Record<string, unknown> | undefined
  if (plan.split === 'css') components = splitCss(page, files, wholePage)
  if (plan.split === 'vue') {
    const exports = collectVueExports(path.join(packageDir, 'src'))
    const apis = (options.readApis ?? ((found) => readComponentApis(packageDir, found)))(exports)
    const result = splitVue(page, files, exports, apis)
    components = result.components
    api = result.api
    wholePage('vue/composables', 'composables.md')
  }

  files.push(indexFile(pkg, plan, page, files))
  resolveLinks(files)
  for (const file of files) file.content = tidy(file.content)
  files.sort((a, b) => a.path.localeCompare(b.path))

  const manifest: Manifest = {
    name: pkg.name,
    version: pkg.version,
    files: files.map(({ path: filePath, title, description }) => ({
      path: filePath,
      title,
      description,
    })),
    ...(components === undefined
      ? {}
      : { components: [...components].sort((a, b) => a.name.localeCompare(b.name)) }),
  }

  rmSync(outDir, { recursive: true, force: true })
  let bytes = 0
  const write = (relative: string, content: string): void => {
    const target = path.join(outDir, relative)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, content)
    bytes += Buffer.byteLength(content)
  }
  for (const file of files) write(file.path, file.content)
  write('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`)
  if (api !== undefined) {
    // One component per line: a fraction of the pretty-printed size, still diffable.
    const lines = Object.entries(api).map(
      ([name, entry]) => `${JSON.stringify(name)}:${JSON.stringify(entry)}`,
    )
    const head = `"name":${JSON.stringify(pkg.name)},"version":${JSON.stringify(pkg.version)}`
    write('api.json', `{${head},"components":{\n${lines.join(',\n')}\n}}\n`)
  }
  return { manifest, files, outDir, bytes }
}

type PageReader = (route: string) => ConvertedPage

/** A hand-written Markdown file, titled by its `# ` heading and described by its first `> ` line. */
function markdownFile(outPath: string, source: string): DocFile {
  const content = source.replace(/\r\n/g, '\n')
  const title = /^# (.+)$/m.exec(content)?.[1]
  const description = /^> (.+)$/m.exec(content)?.[1]
  if (title === undefined || description === undefined) {
    throw new Error(`agent-docs: ${outPath} needs a "# " title and a "> " description`)
  }
  return { path: outPath, title, description, content, route: outPath, whole: true }
}

function familyFile(
  route: string,
  converted: ConvertedPage,
  intro: string,
  list: readonly string[],
  rest: readonly { heading: string; body: string }[],
  outPath: string,
): DocFile {
  const sections = rest.map((section) => `## ${section.heading}\n\n${section.body}`)
  return {
    path: outPath,
    title: converted.title,
    description: converted.description,
    content: [
      `# ${converted.title}`,
      `> ${converted.description}`,
      intro,
      `## Components\n\n${list.join('\n')}`,
      ...sections,
    ].join('\n\n'),
    route,
    whole: true,
  }
}

function sectionFile(
  route: string,
  converted: ConvertedPage,
  heading: string,
  body: string,
  outPath: string,
): DocFile {
  return {
    path: outPath,
    title: heading,
    description: firstSentence(body) || `${heading}, from the ${converted.title} page.`,
    content: `# ${heading}\n\nPart of [${converted.title}](/${route.replace(/\/?index$/, '')}/).\n\n${shiftHeadings(body, -1)}`,
    route,
    whole: false,
  }
}

function splitCss(
  page: PageReader,
  files: DocFile[],
  wholePage: (route: string, outPath: string) => void,
): ComponentEntry[] {
  const entries: ComponentEntry[] = []
  wholePage('css-components/buttons', 'components/button.md')
  const buttons = page('css-components/buttons')
  entries.push({
    name: 'nw-btn',
    file: 'components/button.md',
    kind: 'css',
    parts: [],
    aliases: SYNONYMS['button'] ?? [],
    summary: firstSentence(buttons.body) || buttons.description,
  })
  for (const name of CSS_PAGES) {
    const route = `css-components/${name}`
    const converted = page(route)
    const { intro, sections } = splitSections(converted.body)
    const list: string[] = []
    const rest: { heading: string; body: string }[] = []
    for (const section of sections) {
      if (CSS_PAGE_SECTIONS.has(section.heading)) {
        rest.push(section)
        continue
      }
      const classes = [...section.heading.matchAll(/\.(nw-[\w-]+)/g)].map((match) => match[1] ?? '')
      const slug =
        classes[0]?.replace(/^nw-/, '') ?? slugify(section.heading.replace(/^.*:\s*/, ''))
      const outPath = `components/${slug}.md`
      if (files.some((file) => file.path === outPath)) throw new Error(`duplicate ${outPath}`)
      const file = sectionFile(route, converted, section.heading, section.body, outPath)
      files.push(file)
      list.push(
        `- [${section.heading}](/${route}/#${slugify(section.heading)}): ${file.description}`,
      )
      entries.push({
        name: classes[0] ?? slug,
        file: outPath,
        kind: 'css',
        parts: classes.slice(1),
        aliases: SYNONYMS[slug] ?? [],
        summary: file.description,
      })
    }
    files.push(familyFile(route, converted, intro, list, rest, `families/${name}.md`))
  }
  return entries
}

interface VueSection {
  readonly route: string
  readonly converted: ConvertedPage
  readonly heading: string
  readonly body: string
  readonly roots: readonly string[]
  readonly main: string
  readonly path: string
}

function splitVue(
  page: PageReader,
  files: DocFile[],
  exports: ReadonlyMap<string, string>,
  apis: ReadonlyMap<string, ComponentApi>,
): { components: ComponentEntry[]; api: Record<string, unknown> } {
  const sections: VueSection[] = []
  const families: {
    route: string
    converted: ConvertedPage
    intro: string
    rest: { heading: string; body: string }[]
    name: string
  }[] = []
  for (const route of ['vue/index', ...VUE_PAGES.map((name) => `vue/${name}`)]) {
    const converted = page(route)
    const split = splitSections(converted.body)
    const rest: { heading: string; body: string }[] = []
    for (const section of split.sections) {
      const roots = section.heading.startsWith('Nw')
        ? [...section.heading.matchAll(/\bNw\w+/g)].map((match) => match[0])
        : []
      if (roots.length === 0) {
        rest.push(section)
        continue
      }
      const main = FILE_ROOT[section.heading] ?? roots[0] ?? ''
      sections.push({
        route,
        converted,
        heading: section.heading,
        body: section.body,
        roots,
        main,
        path: `components/${kebab(main.slice(2))}.md`,
      })
    }
    if (route !== 'vue/index') {
      families.push({ route, converted, intro: split.intro, rest, name: route.slice(4) })
    }
  }

  // Every export lands in exactly one file: its own section, the section of the longest root
  // it extends (NwDialogTitle -> NwDialog), the section that mentions it most, or other.md.
  const assigned = new Map<string, string[]>()
  const fileOf = new Map<string, string>()
  const roots = sections.flatMap((section) => section.roots.map((root) => ({ root, section })))
  for (const name of [...exports.keys()].sort()) {
    const home = EXPORT_HOME[name]
    const exact = roots.find((entry) => entry.root === (home ?? name))
    const prefix = roots
      .filter((entry) => name.startsWith(entry.root))
      .sort((a, b) => b.root.length - a.root.length)[0]
    let target = (exact ?? prefix)?.section.path
    if (target === undefined) {
      const pattern = new RegExp(`\\b${name}\\b`, 'g')
      const best = sections
        .map((section) => ({ section, count: section.body.match(pattern)?.length ?? 0 }))
        .filter((entry) => entry.count > 0)
        .sort((a, b) => b.count - a.count)[0]
      target = best?.section.path ?? 'components/other.md'
    }
    fileOf.set(name, target)
    assigned.set(target, [...(assigned.get(target) ?? []), name])
  }

  // Exports that are the same .vue file under another name (NwSheet is NwDialog).
  const sameAs = new Map<string, string[]>()
  for (const [name, file] of exports) {
    sameAs.set(
      name,
      [...exports]
        .filter(([other, otherFile]) => other !== name && otherFile === file)
        .map(([other]) => other)
        .sort(),
    )
  }

  const components: ComponentEntry[] = []
  const seen = new Set<string>()
  for (const section of sections) {
    if (seen.has(section.path)) throw new Error(`duplicate ${section.path}`)
    seen.add(section.path)
    const names = assigned.get(section.path) ?? []
    const ordered = [
      ...section.roots.filter((root) => names.includes(root)),
      ...names.filter((name) => !section.roots.includes(name)),
    ]
    const file = sectionFile(
      section.route,
      section.converted,
      section.heading,
      section.body,
      section.path,
    )
    file.content += `\n\n${renderApi(ordered, apis, sameAs)}`
    files.push(file)
    const slug = section.path.slice('components/'.length, -'.md'.length)
    components.push({
      name: section.main,
      file: section.path,
      kind: 'vue',
      parts: ordered.filter((name) => name !== section.main),
      aliases: SYNONYMS[slug] ?? [],
      summary: file.description,
    })
  }
  const others = assigned.get('components/other.md') ?? []
  if (others.length > 0) {
    files.push({
      path: 'components/other.md',
      title: 'Other components',
      description: 'Exported components the guides do not cover yet, with their generated API.',
      content: `# Other components\n\nExported components the guides do not cover yet.\n\n${renderApi(others, apis, sameAs)}`,
      whole: false,
    })
    for (const name of others) {
      components.push({
        name,
        file: 'components/other.md',
        kind: 'vue',
        parts: [],
        aliases: [],
        summary: '',
      })
    }
  }

  for (const family of families) {
    const list = sections
      .filter((section) => section.route === family.route)
      .map(
        (section) =>
          `- [${section.heading}](/${family.route}/#${slugify(section.heading)}): ${firstSentence(section.body)}`,
      )
    files.push(
      familyFile(
        family.route,
        family.converted,
        family.intro,
        list,
        family.rest,
        `families/${family.name}.md`,
      ),
    )
  }

  const api: Record<string, unknown> = {}
  for (const name of [...exports.keys()].sort()) {
    const entry = apis.get(name)
    if (entry === undefined) throw new Error(`no API for ${name}`)
    api[name] = { file: fileOf.get(name), ...entry }
  }
  return { components, api }
}

function indexFile(
  pkg: { name: string; version: string; description: string },
  plan: PackagePlan,
  page: PageReader,
  files: readonly DocFile[],
): DocFile {
  const blocks = [`# ${pkg.name} ${pkg.version}`, pkg.description]
  let overviewSections: { heading: string; body: string }[] = []
  if (plan.overview !== undefined) {
    const split = splitSections(page(plan.overview.route).body)
    const keep = plan.overview.sections
    overviewSections = split.sections.filter((section) =>
      keep === undefined ? !section.heading.startsWith('Nw') : keep.includes(section.heading),
    )
    if (keep === undefined && split.intro !== '') blocks.push(split.intro)
  }
  const hasInstall = overviewSections.some((section) => section.heading === 'Install')
  if (plan.installTab !== undefined && !hasInstall) {
    const tabs = splitSections(page('getting-started/installation').body, 4).sections
    const tab = tabs.find((section) => section.heading === plan.installTab)
    if (tab === undefined) throw new Error(`no installation tab ${plan.installTab}`)
    blocks.push(`## Install\n\n${tab.body}`)
  }
  if (plan.install !== undefined) blocks.push(`## Install\n\n${plan.install}`)
  if (plan.conventions !== undefined) blocks.push(`## Conventions\n\n${plan.conventions}`)
  for (const section of overviewSections) blocks.push(`## ${section.heading}\n\n${section.body}`)
  const list = [...files]
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((file) => `- [${file.path}](${file.path}): ${file.description}`)
  blocks.push(
    `## Files\n\nEvery file below documents ${pkg.name} ${pkg.version}. Read the ones you need before writing code.\n\n${list.join('\n')}`,
  )
  const overviewRoute = plan.overview?.sections === undefined ? plan.overview?.route : undefined
  return {
    path: 'index.md',
    title: `${pkg.name} ${pkg.version}`,
    description: 'Setup, conventions and the list of every doc file.',
    content: blocks.join('\n\n'),
    ...(overviewRoute === undefined ? {} : { route: overviewRoute }),
    whole: overviewRoute !== undefined,
  }
}

/** Rewrites site links: relative when the target is in this package's docs, absolute otherwise. */
export function resolveLinks(files: readonly DocFile[]): void {
  const anchors = new Map(
    files.map((file) => [file, new Set(headingsOf(file.content).map((h) => h.slug))]),
  )
  const titleSlug = new Map(
    files.map((file) => [file, slugify(file.content.match(/^# (.+)$/m)?.[1] ?? '')]),
  )
  const routes = new Set(files.flatMap((file) => (file.route === undefined ? [] : [file.route])))
  const resolve = (href: string, from: DocFile): string => {
    const [pathname = '', anchor = ''] = href.split('#')
    let route = pathname.replace(/^\/+|\/+$/g, '') || 'index'
    if (routes.has(`${route}/index`)) route = `${route}/index`
    const candidates = files.filter((file) => file.route === route)
    const relative = (to: DocFile, hash: string): string => {
      const target = to === from ? '' : path.posix.relative(path.posix.dirname(from.path), to.path)
      const keep = hash !== '' && hash !== titleSlug.get(to)
      return `${target}${keep ? `#${hash}` : ''}` || to.path.split('/').at(-1) || to.path
    }
    if (anchor !== '') {
      const owner =
        candidates.find((file) => !file.whole && anchors.get(file)?.has(anchor)) ??
        candidates.find((file) => anchors.get(file)?.has(anchor))
      if (owner !== undefined) return relative(owner, anchor)
    }
    const whole = candidates.find((file) => file.whole)
    if (whole !== undefined) return relative(whole, anchors.get(whole)?.has(anchor) ? anchor : '')
    return routeUrl(route, anchor)
  }
  for (const file of files) {
    file.content = mapProse(file.content, (prose) =>
      prose.replace(/\]\((\/[^)\s]*)\)/g, (_, href: string) => `](${resolve(href, file)})`),
    )
  }
}
