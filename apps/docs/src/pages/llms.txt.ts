import type { APIRoute } from 'astro'
import { details, docPackages, isFoundation, readPackageDocs, summary } from '../lib/agent-docs'

export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => (site ? new URL(path, site).href : path)
  const packages = docPackages.map(readPackageDocs)
  const fileLinks = (id: string, files: { path: string; title: string; description: string }[]) =>
    files.map(
      (file) => `- [${file.title}](${url(`/llms/${id}/${file.path}`)}): ${file.description}`,
    )
  const foundations = readPackageDocs('css').files.filter(isFoundation)

  const text = [
    '# Nyxwire',
    `> ${summary}`,
    details,
    '## Docs',
    [
      `- [Install guide](${url('/install.md')}): the steps a coding agent follows to add Nyxwire to a project and set up its AGENTS.md docs index, MCP server and agent skill`,
      `- [Complete docs](${url('/llms-full.txt')}): every file below in one document`,
      `- [Compact docs](${url('/llms-small.txt')}): the flavors page and every package's overview (setup, conventions and its list of files), for small context windows`,
      ...packages.map(
        (pkg) => `- [${pkg.name}](${url(`/llms/${pkg.id}.txt`)}): ${pkg.description}`,
      ),
    ].join('\n'),
    '## Foundations',
    fileLinks('css', foundations).join('\n'),
    ...packages.flatMap((pkg) => [
      `## ${pkg.name}`,
      fileLinks(
        pkg.id,
        pkg.files.filter((file) => !isFoundation(file)),
      ).join('\n'),
    ]),
  ].join('\n\n')

  return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
