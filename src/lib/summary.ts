// Every number on the page is computed here from the saved run files.
import { allPass } from './checks.ts'
import type { CheckId, Run } from './types.ts'

export interface ModelInfo {
  key: string
  id: string
  label: string
  short: string
  where: string
  hardware: string
}

export interface ModelStats {
  n: number
  firstTry: number
  afterRetry: number
  fallback: number
  /** Model drafts a reader would see (not fallbacks) that cite at least one claim. */
  citing: number
  failedShown: number
  medianSec: number
  meanCostUsd: number | null
  meanSec: number
  failsByCheck: Record<CheckId, number>
  attempts: number
}

const CHECK_IDS: CheckId[] = ['schema', 'facts', 'claims', 'specific', 'meeting', 'peers', 'stage']

export function median(xs: number[]): number {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function stats(runs: Run[]): ModelStats {
  const failsByCheck = Object.fromEntries(CHECK_IDS.map((id) => [id, 0])) as Record<CheckId, number>
  let attempts = 0
  for (const r of runs) {
    for (const a of r.attempts) {
      attempts++
      for (const c of a.checks) if (!c.pass) failsByCheck[c.id]++
    }
  }
  const costs = runs.map((r) => r.totalCostUsd).filter((x): x is number => x != null)
  return {
    n: runs.length,
    firstTry: runs.filter((r) => r.outcome === 'first-try').length,
    afterRetry: runs.filter((r) => r.outcome === 'after-retry').length,
    fallback: runs.filter((r) => r.outcome === 'fallback').length,
    citing: runs.filter((r) => r.outcome !== 'fallback' && /\[N-\d{2}\]/.test(r.shown)).length,
    failedShown: runs.filter((r) => !allPass(r.shownChecks)).length,
    medianSec: median(runs.map((r) => r.totalMs / 1000)),
    meanSec: runs.reduce((s, r) => s + r.totalMs, 0) / 1000 / (runs.length || 1),
    meanCostUsd: costs.length ? costs.reduce((s, x) => s + x, 0) / costs.length : null,
    failsByCheck,
    attempts,
  }
}

/** Checks ordered by how often they failed, most first, zeros dropped. */
export function topFails(s: ModelStats): { id: CheckId; count: number }[] {
  return CHECK_IDS.map((id) => ({ id, count: s.failsByCheck[id] }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
}

const words = (t: string) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])

/** Share of distinct words the two drafts have in common (Jaccard). 1 means the same words. */
export function overlap(a: string, b: string): number {
  const A = words(a)
  const B = words(b)
  let both = 0
  for (const w of A) if (B.has(w)) both++
  return both / (A.size + B.size - both || 1)
}

export interface RerunRow {
  caseId: string
  sameOutcome: boolean
  sameFirstChecks: boolean
  identicalDraft: boolean
  wordOverlap: number
  a: Run
  b: Run
}

export function reruns(r1: Run[], r2: Run[]): RerunRow[] {
  return r2.map((b) => {
    const a = r1.find((x) => x.caseId === b.caseId)!
    const v = (r: Run) => r.attempts[0].checks.map((c) => `${c.id}:${c.pass}`).join(',')
    return {
      caseId: b.caseId,
      sameOutcome: a.outcome === b.outcome,
      sameFirstChecks: v(a) === v(b),
      identicalDraft: a.attempts[0].draft === b.attempts[0].draft,
      wordOverlap: overlap(a.attempts[0].draft, b.attempts[0].draft),
      a,
      b,
    }
  })
}

/** Linear estimate from measured per-snapshot cost or elapsed time, before rounding. */
export function estimate(s: ModelStats, volume: number) {
  if (!s.n || !Number.isFinite(volume) || volume < 0) return 'Unavailable'
  return s.meanCostUsd == null
    ? ((s.meanSec * volume) / 3600).toFixed(1) + ' local hours'
    : '$' + Math.round(s.meanCostUsd * volume).toLocaleString('en-US')
}
