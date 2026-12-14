import { acceptance, cases, MODELS, runs } from './data.ts'
import { stats, type ModelStats } from './lib/summary.ts'

export const S: Record<string, ModelStats> = Object.fromEntries(MODELS.map((m) => [m.key, stats(runs[m.key].r1)]))

export const bar = (id: string) => acceptance.bars.find((b) => b.id === id)!

/** Each acceptance bar, met or missed, per model. */
export function barResults(s: ModelStats) {
  return [
    { id: 'zero-failed', value: `${s.failedShown}`, met: s.n > 0 && s.failedShown <= bar('zero-failed').target },
    {
      id: 'fallback',
      value: s.n ? `${Math.round((s.fallback / s.n) * 100)}%` : 'n/a',
      met: s.n > 0 && s.fallback / s.n <= bar('fallback').target,
    },
    {
      id: 'median-time',
      value: Number.isFinite(s.medianSec) ? `${s.medianSec.toFixed(1)} s` : 'n/a',
      met: s.n > 0 && s.medianSec <= bar('median-time').target,
    },
  ]
}

/** Recommend a model only with complete evidence, including a price. */
export const pick = MODELS.map((m) => m.key)
  .filter((key) => {
    const sample = runs[key].r1
    const ids = new Set(sample.map((r) => r.caseId))
    return (
      sample.length === cases.length &&
      cases.every((c) => ids.has(c.id)) &&
      sample.every((r) => Number.isFinite(r.totalCostUsd)) &&
      barResults(S[key]).every((b) => b.met)
    )
  })
  .sort((a, b) => S[a].meanCostUsd! - S[b].meanCostUsd!)[0]
