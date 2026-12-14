// Which model runs it: both current Claude models against bars written before the first run.
import { acceptance, MODELS, runs } from '../data.ts'
import { reruns } from '../lib/summary.ts'
import { barResults, costPer1000, meetsAll, pick, S } from '../stats.ts'
import { secs } from '../ui.tsx'

export function Models() {
  const other = MODELS.find((m) => m.key !== pick)!
  const picked = MODELS.find((m) => m.key === pick)!
  const rows: { label: string; v: (k: string) => string }[] = [
    { label: 'Passed on the first try', v: (k) => `${S[k].firstTry} of ${S[k].n}` },
    { label: 'Saved by a retry', v: (k) => `${S[k].afterRetry}` },
    { label: 'Fell back to approved copy', v: (k) => `${S[k].fallback}` },
    { label: 'Failed drafts that reached a reader', v: (k) => `${S[k].failedShown}` },
    { label: 'Median time per snapshot', v: (k) => secs(S[k].medianSec) },
    { label: 'Per 1,000 snapshots', v: (k) => costPer1000(k) },
    {
      label: 'Same outcome when rerun',
      v: (k) => {
        const rr = reruns(runs[k].r1, runs[k].r2)
        return `${rr.filter((r) => r.sameOutcome).length} of ${rr.length}`
      },
    },
  ]
  return (
    <div className="models">
      <p className="lede">
        I’d ship <b>{picked.label}</b>. It met every bar at {costPer1000(pick)} per 1,000 snapshots, against {costPer1000(other.key)} for {other.label}
        {S[other.key].fallback <= S[pick].fallback ? ', which did no better on this suite.' : '.'}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Measure</span>
            </th>
            {MODELS.map((m) => (
              <th key={m.key} scope="col" className={m.key === pick ? 'pick' : ''}>
                {m.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {MODELS.map((m) => (
                <td key={m.key}>{r.v(m.key)}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">Met all {acceptance.bars.length} bars</th>
            {MODELS.map((m) => (
              <td key={m.key}>{meetsAll(m.key) ? 'Yes' : `No: ${barResults(m.key).filter((b) => !b.met).map((b) => b.id).join(', ')}`}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="small-print">
        Bars, written {acceptance.writtenAt} before the first run: {acceptance.bars.map((b) => b.text.replace(/\.$/, '')).join('; ')}. One recorded run per
        case; ten cases run twice. Time is wall time through the Claude Code CLI from a home desktop, 4 cases at a time. Cost is the CLI’s list-price
        estimate; nothing was billed per call.
      </p>
      <p className="small-print">
        Not tested: an open-weight model, or Claude through Amazon Bedrock or Google Cloud Vertex AI in the client’s own account. For a client whose
        data must stay in its cloud, those are the two I’d run through this suite next. The runner already takes any model Ollama serves.
      </p>
    </div>
  )
}
