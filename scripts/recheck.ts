// Reruns the current checks on every saved attempt. Any difference means the saved runs
// were made with other checks and must be redone. Run: node scripts/recheck.ts
import { readFileSync, readdirSync } from 'node:fs'
import { runChecks } from '../src/lib/checks.ts'
const { cases } = JSON.parse(readFileSync('data/cases.json', 'utf8'))
let n = 0, diff = 0
for (const m of readdirSync('data/runs')) for (const f of readdirSync(`data/runs/${m}`)) {
  if (f === 'meta.json') continue
  const r = JSON.parse(readFileSync(`data/runs/${m}/${f}`, 'utf8'))
  const c = cases.find((x: any) => x.id === r.caseId)
  for (const a of r.attempts) { n++; if (JSON.stringify(runChecks(c, a.draft)) !== JSON.stringify(a.checks)) { diff++; console.log('DIFF', m, f, a.n) } }
  // What the reader saw must also recheck, and the outcome must follow from the attempts.
  const shown = runChecks(c, r.shown)
  const last = r.attempts[r.attempts.length - 1]
  const outcome = r.attempts[0].pass ? 'first-try' : last.pass ? 'after-retry' : 'fallback'
  if (JSON.stringify(shown) !== JSON.stringify(r.shownChecks) || !shown.every((x: any) => x.pass) || outcome !== r.outcome || (r.outcome !== 'fallback' && r.shown !== last.draft)) {
    diff++
    console.log('SHOWN DIFF', m, f)
  }
}
console.log(`${n} attempts rechecked, ${diff} differ`)
process.exit(diff ? 1 : 0)
