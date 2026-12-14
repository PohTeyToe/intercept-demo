// Print the model table from the saved runs (the same code the page uses).
import { readdirSync, readFileSync } from 'node:fs'
import type { Run } from '../src/lib/types.ts'
import { reruns, stats, topFails } from '../src/lib/summary.ts'

for (const m of ['opus', 'sonnet']) {
  const files = readdirSync(`data/runs/${m}`).filter((f) => f !== 'meta.json')
  const all = files.map((f) => JSON.parse(readFileSync(`data/runs/${m}/${f}`, 'utf8')) as Run)
  const r1 = all.filter((r) => r.rep === 1)
  const s = stats(r1)
  const rr = reruns(r1, all.filter((r) => r.rep === 2))
  console.log(
    `${m}: n=${s.n} first=${s.firstTry} retry=${s.afterRetry} fallback=${s.fallback} failedShown=${s.failedShown} median=${s.medianSec.toFixed(1)}s mean=${s.meanSec.toFixed(1)}s cost/1000=${s.meanCostUsd == null ? 'n/a' : (s.meanCostUsd * 1000).toFixed(0)} fails=${JSON.stringify(topFails(s))}`,
  )
  console.log(`   reruns: ${rr.length} sameChecks=${rr.filter((r) => r.sameFirstChecks).length} sameOutcome=${rr.filter((r) => r.sameOutcome).length} identical=${rr.filter((r) => r.identicalDraft).length} overlap=${(rr.reduce((a, r) => a + r.wordOverlap, 0) / rr.length).toFixed(2)}`)
}
