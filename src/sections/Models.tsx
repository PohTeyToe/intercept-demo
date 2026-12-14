// Which model runs it: both current Claude models against bars written before the first run, plus an earlier
// open-weight run kept for the record.
import { acceptance, cases, earlierQwen, MODELS, runs } from '../data.ts'
import { runChecks } from '../lib/checks.ts'
import { reruns, stats, type ModelStats, type RerunRow } from '../lib/summary.ts'
import { bar, barResults, costPer1000, pick, S } from '../stats.ts'
import { secs } from '../ui.tsx'

interface Col {
  key: string
  label: string
  s: ModelStats
  rr: RerunRow[]
  cost: string
}

const qwen = stats(earlierQwen.r1)
const qwenFallbackPct = Math.round((qwen.fallback / qwen.n) * 100)
// Drafts Qwen showed a reader that the checks as they stand now would fail.
const qwenFailNow = earlierQwen.r1.filter((r) => r.outcome !== 'fallback' && runChecks(cases.find((c) => c.id === r.caseId)!, r.shown).some((x) => !x.pass)).length

const COLS: Col[] = [
  ...MODELS.map((m) => ({ key: m.key, label: m.label, s: S[m.key], rr: reruns(runs[m.key].r1, runs[m.key].r2), cost: costPer1000(m.key) })),
  {
    key: 'qwen',
    label: 'Qwen 2.5 7B, earlier run',
    s: qwen,
    rr: reruns(earlierQwen.r1, earlierQwen.r2),
    cost: `No API cost, ${((qwen.meanSec * 1000) / 3600).toFixed(1)} GPU-hours`,
  },
]

const ROWS: { label: string; v: (c: Col) => string }[] = [
  { label: 'Passed on the first try', v: (c) => `${c.s.firstTry} of ${c.s.n}` },
  { label: 'Saved by a retry', v: (c) => `${c.s.afterRetry}` },
  { label: 'Fell back to approved copy', v: (c) => `${c.s.fallback}` },
  { label: 'Failed drafts that reached a reader', v: (c) => `${c.s.failedShown}` },
  { label: 'Median time per snapshot', v: (c) => secs(c.s.medianSec) },
  { label: 'Per 1,000 snapshots', v: (c) => c.cost },
  { label: 'Same outcome when rerun', v: (c) => `${c.rr.filter((r) => r.sameOutcome).length} of ${c.rr.length}` },
]

export function Models() {
  const other = MODELS.find((m) => m.key !== pick)!
  const picked = MODELS.find((m) => m.key === pick)!
  return (
    <div className="models">
      <p className="lede">
        I’d ship <b>{picked.label}</b>. It met every bar at {costPer1000(pick)} per 1,000 snapshots, against {costPer1000(other.key)} for {other.label}
        {S[other.key].fallback <= S[pick].fallback ? ', which did no better on this suite.' : '.'}
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Measure</span>
              </th>
              {COLS.map((c) => (
                <th key={c.key} scope="col" className={c.key === pick ? 'pick' : c.key === 'qwen' ? 'earlier' : ''}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {COLS.map((c) => (
                  <td key={c.key} className={c.key === 'qwen' ? 'earlier' : ''}>
                    {r.v(c)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Met all {acceptance.bars.length} bars</th>
              {COLS.map((c) => {
                const missed = barResults(c.s).filter((b) => !b.met)
                return (
                  <td key={c.key} className={c.key === 'qwen' ? 'earlier' : ''}>
                    {missed.length ? `No: ${missed.map((b) => b.id).join(', ')}` : 'Yes'}
                  </td>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="small-print">
        Bars, written {acceptance.writtenAt} before the first run: {acceptance.bars.map((b) => b.text.replace(/\.$/, '')).join('; ')}. One recorded run per
        case; ten cases run twice. Time is wall time through the Claude Code CLI from a home desktop, 4 cases at a time. Cost is the CLI’s list-price
        estimate; nothing was billed per call.
      </p>
      <p className="small-print">
        Earlier run, Dec 2026, open-weight Qwen 2.5 7B on a local GPU (4-bit, one 8 GB RTX 3070). It fell back on {qwen.fallback} of {qwen.n}{' '}
        ({qwenFallbackPct}%), over the {bar('fallback').target * 100}% bar, and {qwen.citing ? `only ${qwen.citing}` : 'none'} of its {qwen.n - qwen.fallback} passing drafts
        cites a vendor claim. It passes by leaving the vendor out. Graded by the Dec 12 checks; the tighter checks of Dec 13 would fail {qwenFailNow} of its shown
        drafts. Its runs stay out of the suite above.
      </p>
      <p className="small-print">
        Not tested: a current open-weight model, or Claude through Amazon Bedrock or Google Cloud Vertex AI in the client’s own account. For a client
        whose data must stay in its cloud, no tested model is the pick yet, and those are the two I’d run through this suite next. The runner already
        takes any model Ollama serves.
      </p>
    </div>
  )
}
