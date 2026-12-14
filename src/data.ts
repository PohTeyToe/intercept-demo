import casesFile from '../data/cases.json'
import vendorFile from '../data/vendor.json'
import acceptanceFile from '../data/acceptance.json'
import type { Case, Run } from './lib/types.ts'
import type { ModelInfo } from './lib/summary.ts'

export const cases = casesFile.cases as Case[]
export const fetchedAt = casesFile.fetchedAt.slice(0, 10)
export const vendor = vendorFile
export const acceptance = acceptanceFile

export const MODELS: ModelInfo[] = [
  {
    key: 'opus',
    id: 'claude-opus-5-5',
    label: 'Claude Opus 5.5',
    short: 'Opus 5.5',
    where: 'Hosted API',
    hardware: 'Anthropic’s API, called through the Claude Code CLI from a Windows desktop, 4 cases at a time',
  },
  {
    key: 'sonnet',
    id: 'claude-sonnet-5-5',
    label: 'Claude Sonnet 5.5',
    short: 'Sonnet 5.5',
    where: 'Hosted API',
    hardware: 'Anthropic’s API, called through the Claude Code CLI from a Windows desktop, 4 cases at a time',
  },
]

const runFiles = import.meta.glob<Run>('../data/runs/*/*.r*.json', { eager: true, import: 'default' })
const metaFiles = import.meta.glob<{ model: string; via: string; prompt: string; startedAt: string; digest?: string; quantization?: string }>(
  '../data/runs/*/meta.json',
  { eager: true, import: 'default' },
)

const keyOf = (path: string) => path.split('/').slice(-2)[0]

export const runs: Record<string, { r1: Run[]; r2: Run[] }> = {}
for (const m of MODELS) runs[m.key] = { r1: [], r2: [] }
for (const [path, run] of Object.entries(runFiles)) {
  const k = keyOf(path)
  if (!runs[k]) continue
  ;(run.rep === 2 ? runs[k].r2 : runs[k].r1).push(run)
}
const order = new Map(cases.map((c, i) => [c.id, i]))
for (const k of Object.keys(runs)) {
  runs[k].r1.sort((a, b) => order.get(a.caseId)! - order.get(b.caseId)!)
  runs[k].r2.sort((a, b) => order.get(a.caseId)! - order.get(b.caseId)!)
}

export const meta: Record<string, (typeof metaFiles)[string]> = {}
for (const [path, m] of Object.entries(metaFiles)) meta[keyOf(path)] = m

/** An earlier recorded run (Dec 12, prompt v3, checks v5) of the open-weight Qwen 2.5 7B. Shown only in the model
 * table; the suite and the live rechecks use the current runs above. */
const earlierFiles = import.meta.glob<Run>('../data/earlier/qwen/*.r*.json', { eager: true, import: 'default' })
export const earlierQwen = { r1: [] as Run[], r2: [] as Run[] }
for (const run of Object.values(earlierFiles)) (run.rep === 2 ? earlierQwen.r2 : earlierQwen.r1).push(run)

export const runFor =(model: string, caseId: string, rep = 1) =>
  (rep === 2 ? runs[model].r2 : runs[model].r1).find((r) => r.caseId === caseId)

export const runDate = (model: string) => meta[model]?.startedAt?.slice(0, 10) ?? 'not run'

/** How a case is named on the page: the company, or the company and what the hard case tests. */
export const caseLabel = (c: Case) => (c.hard ? c.title : c.staged ? `${c.sheet.name}, stale fact` : c.sheet.name)
