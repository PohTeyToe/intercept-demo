// The first screen: one snapshot going through the QA loop, then live checks on the visitor's changes.
import { useEffect, useMemo, useRef, useState } from 'react'
import { caseLabel, cases, fetchedAt, MODELS, runFor, vendor } from '../data.ts'
import { allPass, CHECKS, runChecks } from '../lib/checks.ts'
import { fallback } from '../lib/fallback.ts'
import { fmtCount, fmtMoney } from '../lib/format.ts'
import type { Case, CheckResult, Stage } from '../lib/types.ts'
import { Draft, checkInfo, marksOf, secs } from '../ui.tsx'
import { DotField } from './DotField.tsx'
import { BREAKS } from './breaks.ts'
import { BACKING, ledger, type Backing } from '../lib/ledger.ts'

type Phase = 'stream' | 'check' | 'hold'
interface Replay {
  attempt: number
  words: number
  lit: number
  phase: Phase
}
/** What the page shows once the replay is over: the reader's version, one recorded try, or the visitor's own text. */
type View = { kind: 'final' } | { kind: 'try'; n: number } | { kind: 'own' }

/** Watchtower's reasons buyers dismiss vendor content, from Intercept's Intelligent Content page, matched to the check that answers each. */
const BUYERS: Partial<Record<string, { pct: number; reason: string }>> = {
  stage: { pct: 22, reason: 'wrong buying stage' },
  meeting: { pct: 21, reason: 'meeting push too early' },
  specific: { pct: 21, reason: 'overly generic' },
  peers: { pct: 20, reason: 'examples from companies far ahead' },
  claims: { pct: 17, reason: 'claims with no proof' },
}
const STAGES: Stage[] = ['exploring', 'evaluating', 'deciding']
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const tokens = (t: string) => t.match(/\s*\S+/g) ?? []
const claimShort = (id: string) => {
  const t = vendor.claims.find((c) => c.id === id)?.text ?? ''
  const words = t.replace(/^(In |Across )?Northwind('s)? /, '').split(' ')
  return words.slice(0, 5).join(' ') + (words.length > 5 ? '…' : '')
}
const failNames = (r: CheckResult[]) => r.filter((x) => !x.pass).map((x) => checkInfo(x.id).name.replace(/^\d\.\s/, ''))
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export interface EngineProps {
  caseId: string
  model: string
  pulled: string[]
  stage: Stage | null
  /** The visitor's own version. Kept by the parent so it survives a change of company or model. */
  own: string | null
  setOwn: (v: string | null | ((t: string | null) => string | null)) => void
  onCase: (id: string) => void
  onModel: (k: string) => void
  onPull: (id: string) => void
  onStage: (s: Stage | null) => void
}

/** The reduced-motion setting, live: turning it on mid-replay stops the replay. */
function useReducedMotion() {
  const [r, setR] = useState(reduced)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setR(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return r
}

const START: Replay = { attempt: 0, words: 0, lit: 0, phase: 'stream' }

/** Mounted once per company and model (the parent keys it), so no state from another run can index this one. */
export function Engine({ caseId, model, pulled, stage, own, setOwn, onCase, onModel, onPull, onStage }: EngineProps) {
  const base = cases.find((c) => c.id === caseId)!
  const c: Case = useMemo(() => (stage ? { ...base, reader: { ...base.reader, stage } } : base), [base, stage])
  const run = runFor(model, caseId)!
  const m = MODELS.find((x) => x.key === model)!
  const still = useReducedMotion()

  // Under reduced motion nothing streams, so the page opens on the first failed try: the catch is the point.
  const stillView: View = run.attempts.length > 1 ? { kind: 'try', n: 0 } : { kind: 'final' }
  const [replay, setReplay] = useState<Replay | null>(() => (reduced() ? null : START))
  const [paused, setPaused] = useState(false)
  const [view, setView] = useState<View>(() => (reduced() ? stillView : { kind: 'final' }))
  const [editing, setEditing] = useState(false)
  const [showFailed, setShowFailed] = useState(false)

  const stop = () => {
    setReplay(null)
    setPaused(false)
  }
  // A rule change, or reduced motion switched on, ends the replay: from here the page is live.
  const rulesKey = `${pulled.join()}|${stage}`
  const prevRules = useRef(rulesKey)
  useEffect(() => {
    if (prevRules.current === rulesKey) return
    prevRules.current = rulesKey
    stop()
    setShowFailed(false)
  }, [rulesKey])
  useEffect(() => {
    if (still) stop()
  }, [still])

  // The replay clock: stream a recorded try, light the checks, hold, then the next try.
  // Whether a try passed is decided by the current rules, the same verdict the lights show.
  const att = replay ? (run.attempts[replay.attempt] ?? null) : null
  const attTokens = useMemo(() => (att ? tokens(att.draft) : []), [att])
  const approved = useMemo(() => fallback(c, pulled), [c, pulled])
  const recordedFinal = run.outcome === 'fallback' ? approved : run.shown
  const tryN = view.kind === 'try' && run.attempts[view.n] ? view.n : null
  const liveText = view.kind === 'own' ? (own ?? '') : tryN != null ? run.attempts[tryN].draft : recordedFinal
  const checks = useMemo(() => runChecks(c, att ? att.draft : liveText, { pulled }), [c, att, liveText, pulled])
  const pass = allPass(checks)
  const finalPass = useMemo(() => allPass(runChecks(c, recordedFinal, { pulled })), [c, recordedFinal, pulled])
  const lastTry = replay ? replay.attempt >= run.attempts.length - 1 : false

  useEffect(() => {
    if (!replay || paused || !att) return
    let ms = 0
    let next: Replay | null = replay
    if (replay.phase === 'stream') {
      ms = 30
      next = replay.words >= attTokens.length ? { ...replay, phase: 'check' } : { ...replay, words: replay.words + 3 }
    } else if (replay.phase === 'check') {
      ms = 190
      next = replay.lit >= CHECKS.length ? { ...replay, phase: 'hold' } : { ...replay, lit: replay.lit + 1 }
    } else {
      ms = pass ? 900 : 2200
      next = !pass && !lastTry ? { attempt: replay.attempt + 1, words: 0, lit: 0, phase: 'stream' } : null
    }
    const t = setTimeout(() => setReplay(next), ms)
    return () => clearTimeout(t)
  }, [replay, paused, att, attTokens.length, pass, lastTry])

  // What is on the page.
  const text = att ? attTokens.slice(0, replay!.words).join('') : liveText
  const lit = replay ? (replay.phase === 'stream' ? 0 : replay.lit) : CHECKS.length
  const streaming = replay?.phase === 'stream'

  // A failing reader version swaps to the approved copy in front of the visitor.
  const swap = !replay && !pass && tryN == null && !editing && !showFailed
  const pageText = swap ? approved : text
  const pageChecks = swap ? runChecks(c, approved, { pulled }) : checks
  const backing = useMemo(() => ledger(c, pageText), [c, pageText])
  const marks = streaming || (replay && replay.phase === 'check' && replay.lit < CHECKS.length) ? [] : marksOf(pageChecks)

  const show = (v: View) => {
    setView(v)
    setEditing(false)
    setShowFailed(v.kind === 'own')
  }
  const startEdit = () => {
    stop()
    setOwn((o) => o ?? liveText)
    setView({ kind: 'own' })
    setEditing(true)
  }
  const replayAgain = () => {
    setEditing(false)
    setShowFailed(false)
    setPaused(false)
    if (still) return setView(stillView)
    setView({ kind: 'final' })
    setReplay(START)
  }

  // The stamp at the top of the page says what happens to this version.
  let stamp: { tone: 'run' | 'pass' | 'fail' | 'approved'; text: string }
  if (replay) {
    const n = replay.attempt + 1
    if (replay.phase === 'stream') stamp = { tone: 'run', text: n === 1 ? `${m.short} is writing try 1 of 3` : `Try ${n} of 3, with the failed check fed back` }
    else if (replay.phase === 'check') stamp = { tone: 'run', text: 'Running the checks' }
    else if (pass) stamp = { tone: 'pass', text: 'Passed all six. Ships to the reader.' }
    else if (!lastTry) stamp = { tone: 'fail', text: `Try ${n} fails ${list(failNames(checks))}. Sending it back.` }
    else stamp = { tone: 'fail', text: `Try ${n} fails ${list(failNames(checks))}. No recorded try left, so: approved copy.` }
  } else if (tryN != null) {
    const a = run.attempts[tryN]
    stamp = pass ? { tone: 'pass', text: `Try ${a.n} passed all six.` } : { tone: 'fail', text: `Try ${a.n} failed ${list(failNames(checks))}${a.pass ? ' under your rules' : ''}.` }
  } else if (swap) {
    stamp = { tone: 'approved', text: `Approved copy. The draft now fails ${list(failNames(checks))}.` }
  } else if (pass) {
    stamp = { tone: 'pass', text: view.kind === 'own' ? 'Your version passes all six. It would ship.' : 'Passed all six. It ships with no one reviewing it.' }
  } else {
    stamp = { tone: 'fail', text: `Fails ${list(failNames(checks))}. The reader would get approved copy.` }
  }

  const cited = [...new Set([...(liveText.match(/N-\d{2}/g) ?? []), ...pulled])].filter((id) => vendor.claims.some((x) => x.id === id))
  // On a phone the rules panel sits below the page, so the most-cited claim on this page gets a button up top.
  const quick = ['N-05', ...cited].find((id) => cited.includes(id))
  const s = c.sheet
  const facts = [
    s.country,
    s.founded && `founded ${s.founded}`,
    s.employees && `${fmtCount(s.employees)} staff`,
    s.revenue && `${fmtMoney(s.revenue)} revenue`,
  ].filter(Boolean) as string[]
  const tries = replay ? run.attempts.slice(0, replay.attempt + 1) : run.attempts

  return (
    <div className="engine">
      <div className="toolbar">
        <label className="field">
          <span>Reader’s company</span>
          <select value={caseId} onChange={(e) => onCase(e.target.value)}>
            {[false, true].map((hard) => (
              <optgroup key={String(hard)} label={hard ? 'Built to break it' : 'Public companies'}>
                {cases
                  .filter((x) => x.hard === hard)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {caseLabel(x)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="seg" role="group" aria-label="Model">
          {MODELS.map((x) => (
            <button key={x.key} aria-pressed={x.key === model} onClick={() => onModel(x.key)}>
              {x.short}
            </button>
          ))}
        </div>
        {quick && (
          <button className="pull quick" aria-pressed={pulled.includes(quick)} onClick={() => onPull(quick)}>
            {pulled.includes(quick) ? (
              <>
                <b>{quick}</b> pulled. Undo
              </>
            ) : (
              <>
                Legal pulls <b>{quick}</b>
              </>
            )}
          </button>
        )}
        <a className="link quick" href="#rules">
          More rules
        </a>
        <button className="link play" onClick={() => (replay ? setPaused((p) => !p) : replayAgain())}>
          {replay ? (paused ? 'Resume' : 'Pause') : still ? 'Show the first try' : 'Replay the run'}
        </button>
      </div>

      <article className={`page ${swap ? 'is-approved' : ''}`} aria-label={`Snapshot page for ${s.name}`}>
        <header className="page-head">
          <DotField paused={paused || !replay || still} />
          <p className="kicker">
            The AI Readiness Guide · Northwind Compute <span className="mock">made-up vendor</span>
          </p>
          <h2>
            AI readiness snapshot for <span>{s.name}</span>
          </h2>
          <p className="confirmed">
            <span>Confirmed by the reader:</span> {facts.join(' · ')} · {vendor.stages[c.reader.stage].label}
          </p>
          <ol className="lights" aria-label="Checks">
            {CHECKS.map((k, i) => {
              const r = checks.find((x) => x.id === k.id)!
              const on = i < lit
              return (
                <li key={k.id} className={on ? (r.pass ? 'ok' : 'bad') : 'wait'} title={`${k.name}: ${on ? r.detail : 'waiting'}`}>
                  {k.short}
                </li>
              )
            })}
          </ol>
        </header>
        <div className={`stamp ${stamp.tone}`} aria-live="polite">
          <span className="dot" aria-hidden />
          <span className="msg">{stamp.text}</span>
          {editing ? (
            <button
              className="link"
              onClick={() => {
                setEditing(false)
                setShowFailed(true)
              }}
            >
              Done, show it on the page
            </button>
          ) : (
            !replay &&
            !pass &&
            tryN == null && (
              <button className="link" onClick={() => setShowFailed((v) => !v)}>
                {swap ? 'Show the failed draft' : 'Show what the reader gets'}
              </button>
            )
          )}
        </div>
        <div className="page-body" key={swap ? 'approved' : tryN != null ? `try${tryN}` : view.kind}>
          {editing ? (
            <>
              <div className="breaks" role="group" aria-label="Quick edits">
                {BREAKS.map((b) => (
                  <button key={b.label} onClick={() => setOwn((t) => b.apply(t ?? '', c))}>
                    {b.label}
                  </button>
                ))}
                <button onClick={() => setOwn(liveTextFor(run, approved))}>Reset</button>
              </div>
              <textarea
                value={own ?? ''}
                onChange={(e) => setOwn(e.target.value)}
                aria-label="Your version of the snapshot. Type or paste; the checks rerun on every keystroke."
                spellCheck={false}
                autoFocus
              />
              <p className="hint">Keep the three ## headings. Cite a library claim as [N-05].</p>
            </>
          ) : (
            <Draft text={pageText} marks={marks} caret={streaming} />
          )}
        </div>
      </article>
      <p className="under small-print">
        {view.kind === 'own'
          ? 'Your text, checked in your browser by the same code the runner used. No model call.'
          : `Recorded ${m.label} run, ${run.finishedAt.slice(0, 10)}, replayed. It took ${secs(run.totalMs / 1000)}.`}{' '}
        Facts: Wikidata{' '}
        {s.qid && (
          <a href={`https://www.wikidata.org/wiki/${s.qid}`} target="_blank" rel="noreferrer">
            {s.qid}
          </a>
        )}
        , fetched {fetchedAt}.{c.staged ? ` Hard case: ${c.staged}` : ''}
        {swap && ' No model runs on this page, so a failing draft goes straight to approved copy. Live, it would get two more tries first.'}
      </p>

      <aside className="panel" aria-label="QA loop">
        <section>
          <h3 className="label">The QA loop</h3>
          <ol className="track">
            {tries.map((a, i) => {
              const current = replay ? replay.attempt === i : tryN === i
              const done = !replay || replay.attempt > i || replay.phase === 'hold'
              return (
                <li key={i}>
                  <button
                    className={`${done ? (a.pass ? 'ok' : 'bad') : 'run'} ${current ? 'on' : ''}`}
                    disabled={!!replay}
                    onClick={() => show({ kind: 'try', n: i })}
                  >
                    Try {a.n} {done ? (a.pass ? '✓' : '✕') : '…'}
                  </button>
                </li>
              )
            })}
            {!replay && (
              <li>
                <button
                  className={`${view.kind === 'final' ? 'on' : ''} ${finalPass ? 'ok' : 'appr'}`}
                  onClick={() => show({ kind: 'final' })}
                >
                  {run.outcome === 'fallback' || !finalPass ? 'Approved copy' : 'Reader sees'}
                </button>
              </li>
            )}
            {own != null && !replay && (
              <li>
                <button className={view.kind === 'own' ? 'on' : ''} onClick={() => show({ kind: 'own' })}>
                  Yours
                </button>
              </li>
            )}
          </ol>
          <ul className="checks">
            {CHECKS.map((k, i) => {
              const r = checks.find((x) => x.id === k.id)!
              const on = i < lit
              return (
                <li key={k.id} className={on ? (r.pass ? 'ok' : 'bad') : 'wait'}>
                  <span className="light" aria-hidden />
                  <span className="name" title={k.why}>
                    {k.name.replace(/^\d\.\s/, '')}
                  </span>
                  {BUYERS[k.id] && (
                    <span className="buyers" title={`Watchtower: in ${BUYERS[k.id]!.pct}% of 16,077 public buyer conversations, vendor content was dismissed as ${BUYERS[k.id]!.reason}`}>
                      {BUYERS[k.id]!.pct}%
                    </span>
                  )}
                  {on && !r.pass && <span className="why">{r.detail}</span>}
                  <span className="sr-only">{on ? (r.pass ? 'passed' : 'failed') : 'waiting'}</span>
                </li>
              )
            })}
          </ul>
          <div className="backing">
            <p className="q">What backs each sentence</p>
            <ol className="strip" aria-label="What backs each sentence on the page">
              {backing.map((b, i) => (
                <li key={i} className={b.backing} title={`${BACKING[b.backing]}: ${b.sentence}`} />
              ))}
            </ol>
            <ul className="legend small">
              {(Object.keys(BACKING) as Backing[]).map((k) => {
                const n = backing.filter((b) => b.backing === k).length
                return n ? (
                  <li key={k}>
                    <i className={k} /> {n} {BACKING[k]}
                  </li>
                ) : null
              })}
            </ul>
          </div>
          <p className="small-print">
            My six checks plus a format gate; Intercept’s page doesn’t list theirs. %: share of 16,077 public buyer conversations dismissing vendor content for that reason (
            <a href="https://interceptgroup.com/insights/intelligent-content/" target="_blank" rel="noreferrer">
              Watchtower
            </a>
            , finance and expense buyers).
          </p>
        </section>

        <section id="rules">
          <h3 className="label">Change a rule</h3>
          <p className="q">Legal pulls a claim from the library</p>
          <div className="chips">
            {cited.map((id) => (
              <button key={id} className="pull" aria-pressed={pulled.includes(id)} onClick={() => onPull(id)} title={vendor.claims.find((x) => x.id === id)?.text}>
                <b>{id}</b> {claimShort(id)}
              </button>
            ))}
            {!cited.length && <span className="small-print">This version cites no claim.</span>}
          </div>
          <p className="q">The reader is</p>
          <div className="seg" role="group" aria-label="Reader’s buying stage">
            {STAGES.map((st) => (
              <button key={st} aria-pressed={c.reader.stage === st} onClick={() => onStage(st === base.reader.stage ? null : st)}>
                {vendor.stages[st].label}
              </button>
            ))}
          </div>
          <button className="btn" onClick={startEdit}>
            {own == null ? 'Write your own version' : 'Keep editing yours'}
          </button>
        </section>
      </aside>
    </div>
  )
}

const liveTextFor = (run: { outcome: string; shown: string }, approved: string) => (run.outcome === 'fallback' ? approved : run.shown)
