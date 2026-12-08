/* Port tracking between this design system and its sibling: Static Bloom and Nyxwire share
   their layout and trade improvements both ways.

   `pnpm ports` fetches the sibling's main branch and lists, in both directions, the commits to
   port. A commit that ports sibling work names each source commit in a
   `Ported-from: <owner>/<repo>@<sha>` trailer. Each repository's ports.json records its decisions
   about the other one's commits: to port, deferred, skipped, or ported without a trailer. Merges
   and bots' commits are never listed. `pnpm ports --help` lists the commands. */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { format, resolveConfig } from 'prettier'

const STATUSES = ['pending', 'deferred', 'skipped', 'ported'] as const
type Status = (typeof STATUSES)[number]

interface Decision {
  status: Status
  subject?: string
  /** This repository's commits that port it, when they carry no Ported-from trailer. */
  by?: string[]
  reason?: string
}

interface Ledger {
  self: { name: string; repo: string }
  sibling: { name: string; repo: string; url: string; branch: string }
  /** The sibling's commits up to this one predate the ledger: only those it decides on count. */
  since?: string
  /** false keeps the sibling's commit subjects out of the ledger, when the sibling is private. */
  subjects?: boolean
  decisions: Record<string, Decision>
}

interface Commit {
  sha: string
  date: string
  subject: string
  portedFrom: { repo: string; sha: string }[]
}

type Verdict = Status | 'new' | 'origin'

interface Row {
  commit: Commit
  verdict: Verdict
  detail: string
}

const HELP = `Usage: pnpm ports [command] [options]

Lists, in both directions, the commits to port between this repository and its sibling.

Commands:
  (none)                      Show the status
  todo <sha> <note...>        Record that a sibling commit should be ported
  defer <sha> <reason...>     Record that a sibling commit waits for a decision or for later
  skip <sha> <reason...>      Record that a sibling commit does not apply here
  ported <sha> <commit...>    Record a port made without a Ported-from trailer
  forget <sha>                Remove the decision about a sibling commit

Options:
  --offline   Use the sibling commits fetched last time
  --all       Also list the ported and skipped commits
  --help      Show this help

A port names its sources: git commit --trailer "Ported-from: <owner>/<repo>@<sha>"`

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    offline: { type: 'boolean', default: false },
    all: { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
})
if (values.help) {
  console.log(HELP)
  process.exit(0)
}

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const git = (...args: string[]): string =>
  execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
const ledgerPath = path.join(root, 'ports.json')

function parseLedger(text: string, name: string): Ledger {
  const ledger = JSON.parse(text) as Ledger
  for (const [sha, decision] of Object.entries(ledger.decisions)) {
    if (!STATUSES.includes(decision.status)) {
      throw new Error(`${name}: ${sha} has the unknown status "${decision.status}"`)
    }
  }
  return ledger
}

const ledger = parseLedger(readFileSync(ledgerPath, 'utf8'), 'ports.json')
const { sibling } = ledger
const remote = sibling.repo.split('/')[1] ?? sibling.repo
const siblingRef = `refs/remotes/${remote}/${sibling.branch}`
const selfName = ledger.self.name

function fetchSibling(): void {
  if (!git('remote').split('\n').includes(remote)) {
    git('remote', 'add', '--no-tags', '-t', sibling.branch, remote, sibling.url)
  }
  if (!values.offline) {
    try {
      git('fetch', '--quiet', remote, sibling.branch)
    } catch (error) {
      const reason = (error as { stderr?: string }).stderr?.trim() || String(error)
      console.warn(
        `Could not fetch ${remote}: ${reason}\nUsing the commits fetched last time; \`git remote set-url ${remote} <url>\` changes the source.\n`,
      )
    }
  }
  try {
    git('rev-parse', '--verify', '--quiet', siblingRef)
  } catch {
    console.error(`No ${sibling.name} commits fetched yet: run pnpm ports without --offline.`)
    process.exit(1)
  }
}

function listCommits(ref: string): Commit[] {
  const fields =
    '%H%x1f%an%x1f%ae%x1f%ad%x1f%s%x1f%(trailers:key=Ported-from,valueonly,separator=%x1d)'
  return git('log', '--no-merges', '--date=short', `--format=${fields}%x1e`, ref)
    .split('\x1e')
    .map((record) => record.trim())
    .filter((record) => record !== '')
    .flatMap((record) => {
      const [sha = '', name = '', email = '', date = '', subject = '', trailers = ''] =
        record.split('\x1f')
      if (name.endsWith('[bot]') || email.includes('[bot]@')) return []
      const portedFrom = trailers.split('\x1d').flatMap((trailer) => {
        const match = /^([\w.-]+\/[\w.-]+)@([0-9a-f]{7,40})\b/.exec(trailer.trim())
        return match?.[1] && match[2] ? [{ repo: match[1], sha: match[2] }] : []
      })
      return [{ sha, date, subject, portedFrom }]
    })
}

const short = (sha: string): string => sha.slice(0, 7)
const find = (commits: readonly Commit[], sha: string): Commit | undefined =>
  commits.find((commit) => commit.sha.startsWith(sha))

/** Where each `source` commit stands in `target`, from the target's trailers and its ledger. */
function compare(
  source: readonly Commit[],
  target: readonly Commit[],
  targetLedger: Ledger,
  sourceLedger: Ledger | undefined,
  ledgerName: string,
): { rows: Row[]; warnings: string[] } {
  const sourceRepo = targetLedger.sibling.repo
  const targetRepo = targetLedger.self.repo
  const warnings: string[] = []
  const portedBy = new Map<string, Commit[]>()
  for (const commit of target) {
    for (const from of commit.portedFrom.filter((trailer) => trailer.repo === sourceRepo)) {
      const origin = find(source, from.sha)
      if (origin === undefined) {
        warnings.push(`${short(commit.sha)} names ${from.repo}@${from.sha}, not a commit of it`)
      } else portedBy.set(origin.sha, [...(portedBy.get(origin.sha) ?? []), commit])
    }
  }
  const portsOfTarget = new Set(
    source
      .filter((commit) => commit.portedFrom.some((trailer) => trailer.repo === targetRepo))
      .map((commit) => commit.sha),
  )
  for (const decision of Object.values(sourceLedger?.decisions ?? {})) {
    for (const sha of decision.by ?? []) {
      const commit = find(source, sha)
      if (commit !== undefined) portsOfTarget.add(commit.sha)
    }
  }
  const decisions = new Map<string, Decision>()
  for (const [sha, decision] of Object.entries(targetLedger.decisions)) {
    const commit = find(source, sha)
    if (commit === undefined)
      warnings.push(`${ledgerName} names ${sha}, not a commit of ${sourceRepo}`)
    else decisions.set(commit.sha, decision)
  }
  let cutoff = source.length
  if (targetLedger.since !== undefined) {
    const since = targetLedger.since
    const index = source.findIndex((commit) => commit.sha.startsWith(since))
    if (index === -1)
      warnings.push(`${ledgerName}'s since, ${since}, is not a commit of ${sourceRepo}`)
    else cutoff = index
  }
  const rows = source.flatMap((commit, index): Row[] => {
    const decision = decisions.get(commit.sha)
    if (index >= cutoff && decision === undefined) return []
    const ports = portedBy.get(commit.sha)
    if (ports !== undefined) {
      const by = ports.map((port) => short(port.sha)).join(', ')
      if (decision !== undefined && decision.status !== 'ported') {
        warnings.push(
          `${short(commit.sha)} is ${decision.status} in ${ledgerName}, but ${by} ports it`,
        )
      }
      return [{ commit, verdict: 'ported', detail: `by ${by}` }]
    }
    if (decision !== undefined) {
      const detail =
        decision.status === 'ported'
          ? `by ${(decision.by ?? []).map(short).join(', ')}`
          : (decision.reason ?? '')
      return [{ commit, verdict: decision.status, detail }]
    }
    return [{ commit, verdict: portsOfTarget.has(commit.sha) ? 'origin' : 'new', detail: '' }]
  })
  return { rows: rows.reverse(), warnings }
}

function print(title: string, report: { rows: Row[]; warnings: string[] }, origin: string): void {
  console.log(title)
  const sections: [string, Verdict[]][] = [
    ['To port', ['new', 'pending']],
    ['Deferred', ['deferred']],
  ]
  if (values.all) sections.push(['Ported', ['ported']], ['Skipped', ['skipped']])
  for (const [label, verdicts] of sections) {
    const rows = report.rows.filter((row) => verdicts.includes(row.verdict))
    if (rows.length === 0) continue
    console.log(`  ${label} (${rows.length}):`)
    for (const { commit, verdict, detail } of rows) {
      const note = verdict === 'new' ? 'not reviewed yet' : detail
      console.log(`    ${short(commit.sha)} ${commit.date} ${commit.subject}`)
      if (note !== '') console.log(`        ${note}`)
    }
  }
  const count = (verdict: Verdict) => report.rows.filter((row) => row.verdict === verdict).length
  console.log(
    `  ${count('new') + count('pending')} to port, ${count('deferred')} deferred, ${count('ported')} ported, ${count('skipped')} skipped, ${count('origin')} ported from ${origin}`,
  )
  for (const warning of report.warnings) console.log(`  Warning: ${warning}`)
  console.log('')
}

function siblingLedger(): Ledger | undefined {
  let text: string
  try {
    text = git('show', `${siblingRef}:ports.json`)
  } catch {
    return undefined
  }
  return parseLedger(text, `${sibling.name}'s ports.json`)
}

async function save(decisions: Record<string, Decision>, siblingCommits: readonly Commit[]) {
  const age = (sha: string) => {
    const index = siblingCommits.findIndex((commit) => commit.sha === sha)
    return index === -1 ? -1 : index
  }
  const sorted = Object.fromEntries(Object.entries(decisions).sort(([a], [b]) => age(b) - age(a)))
  const options = (await resolveConfig(ledgerPath)) ?? {}
  const text = await format(JSON.stringify({ ...ledger, decisions: sorted }), {
    ...options,
    filepath: ledgerPath,
  })
  writeFileSync(ledgerPath, text)
}

fetchSibling()
const siblingCommits = listCommits(siblingRef)
const localCommits = listCommits('HEAD')
const [command, sha, ...rest] = positionals

if (command === undefined) {
  const tip = short(git('rev-parse', siblingRef))
  const theirs = siblingLedger()
  print(
    `${sibling.name} -> ${selfName}: ${sibling.repo} ${sibling.branch} at ${tip}, decisions in ports.json`,
    compare(siblingCommits, localCommits, ledger, theirs, 'ports.json'),
    selfName,
  )
  if (theirs === undefined) {
    console.log(
      `${selfName} -> ${sibling.name}: not tracked, ${sibling.name} has no ports.json yet.`,
    )
  } else {
    print(
      `${selfName} -> ${sibling.name}: HEAD, decisions in ${sibling.name}'s ports.json at ${tip}`,
      compare(localCommits, siblingCommits, theirs, ledger, `${sibling.name}'s ports.json`),
      sibling.name,
    )
  }
} else {
  const target = sha === undefined ? undefined : find(siblingCommits, sha)
  if (target === undefined) {
    console.error(
      `${sha ?? 'A commit'} is not a commit of ${sibling.repo} ${sibling.branch}.\n\n${HELP}`,
    )
    process.exit(1)
  }
  const decisions = { ...ledger.decisions }
  const text = rest.join(' ')
  const subject = ledger.subjects === false ? {} : { subject: target.subject }
  if (command === 'todo' || command === 'defer' || command === 'skip') {
    if (text === '') {
      console.error(`${command} needs a reason.`)
      process.exit(1)
    }
    const status = ({ todo: 'pending', defer: 'deferred', skip: 'skipped' } as const)[command]
    decisions[target.sha] = { status, ...subject, reason: text }
  } else if (command === 'ported') {
    const by = rest.map((ref) => find(localCommits, ref)?.sha ?? ref)
    const unknown = by.filter((ref) => find(localCommits, ref) === undefined)
    if (by.length === 0 || unknown.length > 0) {
      console.error(
        `ported needs commits of HEAD that port it${unknown.length > 0 ? `; unknown: ${unknown.join(', ')}` : ''}.`,
      )
      process.exit(1)
    }
    decisions[target.sha] = { status: 'ported', ...subject, by }
  } else if (command === 'forget') {
    delete decisions[target.sha]
  } else {
    console.error(`Unknown command ${command}.\n\n${HELP}`)
    process.exit(1)
  }
  await save(decisions, siblingCommits)
  console.log(
    `ports.json: ${short(target.sha)} ${target.subject}: ${decisions[target.sha]?.status ?? 'forgotten'}`,
  )
}
