import { useState } from 'react'
import { Cloud, LockKeyhole, ChartNoAxesColumn, ChevronRight } from 'lucide-react'
import { acceptance, cases, earlierQwen, MODELS, runs } from '../data.ts'
import meta from '../../data/earlier/qwen/meta.json'
import { allPass, runChecks } from '../lib/checks.ts'
import { estimate, reruns, stats } from '../lib/summary.ts'
import { bar, barResults, pick, S } from '../stats.ts'
import { Dialog, External, pct, REPO, secs } from '../ui.tsx'

const qwen = stats(earlierQwen.r1)
const qwenFailNow = earlierQwen.r1.filter(
  (r) =>
    r.outcome !== 'fallback' &&
    !allPass(
      runChecks(
        cases.find((c) => c.id === r.caseId)!,
        r.shown,
      ),
    ),
).length
const qwenName = meta.model.replace('qwen', 'Qwen ').replace(':', ' ').replace('b-instruct', 'B Instruct')
const unit = 1000
const rows = [
  ...MODELS.map((m) => ({
    key: m.key,
    name: m.label,
    s: S[m.key],
    tests: reruns(runs[m.key].r1, runs[m.key].r2),
    cost: estimate(S[m.key], unit),
  })),
  { key: 'qwen', name: qwenName, s: qwen, tests: reruns(earlierQwen.r1, earlierQwen.r2), cost: estimate(qwen, unit) },
]
const winner = rows.find((r) => r.key === pick)!
const other = rows.find((r) => r.key !== pick && r.key !== 'qwen')!
const repeatCount = rows[0].tests.length
const stable =
  repeatCount > 0 &&
  rows.filter((r) => r.key !== 'qwen').every((r) => r.tests.length === repeatCount && r.tests.every((t) => t.sameOutcome))
const noFailed = rows.every((r) => r.s.n === cases.length && !r.s.failedShown)
const half = winner?.s.meanCostUsd != null && other.s.meanCostUsd != null && winner.s.meanCostUsd < other.s.meanCostUsd / 2

export function Models() {
  const [volume, setVolume] = useState(unit)
  const [local, setLocal] = useState(false)
  const [detail, setDetail] = useState<(typeof rows)[number]>()
  return (
    <section id="models" className="panel section">
      <div className="section-title">
        <div>
          <p className="kicker">
            <ChartNoAxesColumn /> Model table
          </p>
          <h2>Where can the data go?</h2>
        </div>
        <div className="segment">
          <button aria-pressed={!local} onClick={() => setLocal(false)}>
            <Cloud size={17} /> Hosted API
          </button>
          <button aria-pressed={local} onClick={() => setLocal(true)}>
            <LockKeyhole size={16} /> Client’s cloud
          </button>
        </div>
      </div>
      <div className="decision" key={String(local)} aria-live="polite">
        {local ? (
          <>
            <h3>No pick yet for the client’s own cloud.</h3>
            <p>
              Qwen fell back on {qwen.fallback} of {qwen.n} cases ({pct(qwen.fallback, qwen.n)}), above the{' '}
              {bar('fallback').target * 100}% limit.
              {!qwen.citing && (
                <> It left the vendor out. None of its {qwen.n - qwen.fallback} passing drafts cited a vendor claim.</>
              )}
            </p>
            <p>
              Next I’d test a newer open-weight model and Claude through Amazon Bedrock or Google Cloud Vertex AI in the client’s
              account.
            </p>
          </>
        ) : winner ? (
          <>
            <h3>I’d ship {winner.name}.</h3>
            <p>
              It met every bar{half ? ' at under half ' + other.name.split(' ')[1] + '’s cost' : ''}. For{' '}
              {unit.toLocaleString('en-US')} snapshots, that’s {winner.cost} against {other.cost} at estimated list prices.
            </p>
          </>
        ) : (
          <h3>No hosted model has cleared every bar with complete cost data.</h3>
        )}
      </div>
      <label className="volume">
        Estimate for {volume.toLocaleString('en-US')} readers
        <input
          type="range"
          aria-label="Readers"
          min={unit}
          max={unit * 10}
          step={unit}
          value={volume}
          onChange={(e) => setVolume(e.target.valueAsNumber)}
        />
      </label>
      <div className="legend results">
        <span className="first">First try</span>
        <span className="retry">Retry</span>
        <span className="held">Fallback</span>
      </div>
      <div className="model-cards">
        {rows.map((row) => {
          const { s, name, key, cost } = row
          return (
            <button
              key={key}
              onClick={() => setDetail(row)}
              className={'model ' + (key === (local ? 'qwen' : pick) ? 'featured' : '')}
            >
              <span>
                {name} <ChevronRight size={18} />
              </span>
              <b key={volume}>{estimate(s, volume)}</b>
              <small>
                {key === 'qwen' ? 'Earlier run' : 'List estimate'}
                {volume === unit ? '' : ' · ' + cost} per {unit.toLocaleString('en-US')}
              </small>
              <span className="meter" aria-hidden>
                {(['firstTry', 'afterRetry', 'fallback'] as const).map((k) => (
                  <i key={k} className={k} style={{ flex: s[k] }} />
                ))}
              </span>
              <span>
                {s.firstTry} of {s.n} first try
              </span>
              <small>
                {s.afterRetry} on retry · {s.fallback} fallbacks · {secs(s.medianSec)} median
              </small>
            </button>
          )
        })}
      </div>
      <p className="small">
        Recorded runs, original checks. {noFailed && 'No failed draft reached a reader.'}{' '}
        {stable && (
          <>
            Both Claude models repeated the same outcomes on {repeatCount} of {repeatCount} reruns.
          </>
        )}
      </p>
      <details>
        <summary>Acceptance bars and the earlier Qwen run</summary>
        <p>Written {acceptance.writtenAt}, before the first run</p>
        <ul>
          {acceptance.bars.map((b) => (
            <li key={b.id}>{b.text}</li>
          ))}
        </ul>
        <p>Claude Code CLI estimates and elapsed times on my desktop include retries. These are local timings.</p>
        <p>
          {qwenName} was a baseline that fit my GPU. I ran it at {meta.quantization.slice(1, 2)}-bit precision.{' '}
          {meta.hardware.split('. The box')[0]}.
        </p>
        <p>
          These scores use the original checks. Today’s checks would reject {qwenFailNow} of those drafts. The shelf only rechecks
          Claude.
        </p>
        <External href={REPO + '/tree/master/data'}>Saved runs</External>
      </details>
      {detail && (
        <Dialog close={() => setDetail(undefined)} title={detail.name}>
          <p>{detail.key === 'qwen' ? 'Earlier local run · ' + meta.prompt : 'Claude Code CLI · hosted API'}</p>
          <dl>
            <div>
              <dt>First try</dt>
              <dd>
                {detail.s.firstTry} of {detail.s.n}
              </dd>
            </div>
            <div>
              <dt>Passed on retry</dt>
              <dd>{detail.s.afterRetry}</dd>
            </div>
            <div>
              <dt>Cited a vendor claim</dt>
              <dd>
                {detail.s.citing} of {detail.s.n - detail.s.fallback} passing drafts
              </dd>
            </div>
            <div>
              <dt>Same outcome twice</dt>
              <dd>
                {detail.tests.filter((t) => t.sameOutcome).length} of {detail.tests.length}
              </dd>
            </div>
          </dl>
          <h3>Acceptance bars</h3>
          {barResults(detail.s).map((b) => (
            <p key={b.id}>
              <b>
                {b.met ? 'Met' : 'Missed'} · {b.value}
              </b>
              <br />
              {bar(b.id).text}
            </p>
          ))}
          {detail.key === 'qwen' && (
            <p>
              Open-weight Qwen ran locally with Ollama. No API charges. Current checks flag {qwenFailNow} originally accepted
              drafts.
            </p>
          )}
        </Dialog>
      )}
    </section>
  )
}
