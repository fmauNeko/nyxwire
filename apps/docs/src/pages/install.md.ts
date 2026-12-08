import type { APIRoute } from 'astro'
import { readDocFile } from '../lib/agent-docs'

// The install guide for coding agents, at the address the install.md convention gives it. It is
// the copy @nyxwire/cli ships, which the MCP server also returns as its `install` prompt.
export const GET: APIRoute = () =>
  new Response(readDocFile('cli', 'install.md'), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
