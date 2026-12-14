import { acceptance, MODELS, runs } from './data.ts'
import { stats, topFails, type ModelStats } from './lib/summary.ts'

export const S: Record<string, ModelStats> = Object.fromEntries(MODELS.map((m) => [m.key, stats(runs[m.key].r1)]))

export const bar = (id: string) => acceptance.bars.find((b) => b.id === id)!

/** Each acceptance bar, met or missed, per model. */
export function barResults(key: string) {
  const s = S[key]
  return [
    { id: 'zero-failed', value: `${s.failedShown}`, met: s.n > 0 && s.failedShown <= bar('zero-failed').target },
    { id: 'fallback', value: s.n ? `${Math.round((s.fallback / s.n) * 100)}%` : 'n/a', met: s.n > 0 && s.fallback / s.n <= bar('fallback').target },
    { id: 'median-time', value: Number.isFinite(s.medianSec) ? `${s.medianSec.toFixed(1)} s` : 'n/a', met: s.n > 0 && s.medianSec <= bar('median-time').target },
  ]
}

export const meetsAll = (key: string) => barResults(key).every((b) => b.met)

export function costPer1000(key: string): string {
  const s = S[key]
  if (!s.n) return 'n/a'
  return s.meanCostUsd == null ? 'n/a' : `$${(s.meanCostUsd * 1000).toFixed(0)}`
}

export const fails = (key: string) => topFails(S[key])

/** The cheapest model that met every acceptance bar; if none did, the one with the fewest fallbacks. */
export const pick = (() => {
  const keys = MODELS.map((m) => m.key)
  const ok = keys.filter(meetsAll)
  if (ok.length) return [...ok].sort((a, b) => (S[a].meanCostUsd ?? Infinity) - (S[b].meanCostUsd ?? Infinity))[0]
  return [...keys].sort((a, b) => S[a].fallback - S[b].fallback)[0]
})()
