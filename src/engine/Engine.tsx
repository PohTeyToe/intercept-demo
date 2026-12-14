import research from '../../data/watchtower.json'
import { Fragment, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  CircleAlert,
  Eye,
  FilePenLine,
  ListFilter,
  RotateCcw,
  X,
  ScanLine,
} from 'lucide-react'
import { cases, caseLabel, fetchedAt, MODELS, vendor } from '../data.ts'
import { allPass, runChecks } from '../lib/checks.ts'
import { sheetRows } from '../lib/format.ts'
import { BACKING, ledger } from '../lib/ledger.ts'
import { fallback } from '../lib/fallback.ts'
import type { Case, CheckResult, Run, Stage } from '../lib/types.ts'
import { checkInfo, Dialog, Draft, External, marksOf } from '../ui.tsx'
import { BREAKS } from './breaks.ts'

type Props = {
  base: Case
  run: Run
  model: string
  stage: Stage | null
  pulled: string[]
  onPick: (id: string, model: string) => void
  onStage: (s: Stage | null) => void
  onPull: (id: string) => void
}

function Evidence({ lines }: { lines: ReturnType<typeof ledger>['lines'] }) {
  const [index, setIndex] = useState(0)
  const pos = Math.min(index, lines.length - 1)
  const line = lines[pos]
  return (
    <div className="evidence">
      <h3>Sentence check</h3>
      <p className="small">Select a line. Underlines show matched values.</p>
      <div className="strip">
        {lines.map((l, i) => (
          <button
            key={i}
            aria-pressed={i === pos}
            className={l.backing}
            onClick={() => setIndex(i)}
            aria-label={'Sentence ' + (i + 1) + ', ' + BACKING[l.backing]}
            title={l.sentence}
          />
        ))}
      </div>
      {line && (
        <div className="sample">
          <b className={line.backing}>
            {pos + 1} · {BACKING[line.backing]}
          </b>
          <p>
            {line.values.map(({ field, start, end }, i) => (
              <Fragment key={start}>
                {line.sentence.slice(line.values[i - 1]?.end ?? 0, start)}
                <u title={field}>{line.sentence.slice(start, end)}</u>
              </Fragment>
            ))}
            {line.sentence.slice(line.values.at(-1)?.end ?? 0)}
          </p>
        </div>
      )}
    </div>
  )
}

function Rules({ checks }: { checks: CheckResult[] }) {
  return (
    <div className="rules">
      <h3>Check results</h3>
      {checks.map((ch) => (
        <details key={ch.id} className={ch.pass ? '' : 'caught'}>
          <summary>
            {ch.pass ? <ScanLine size={17} /> : <X size={17} />} {ch.id === 'schema' ? 'Format' : checkInfo(ch.id).name}
          </summary>
          <p>{checkInfo(ch.id).why}</p>
          {research.reasons
            .filter((r) => r.check === ch.id)
            .map((r) => (
              <p key={r.check} className="small">
                {r.share}% of {research.conversations.toLocaleString('en-US')} public finance and expense buyer
                conversations mentioned {r.reason}. <External href={research.url}>Intercept Watchtower</External>
              </p>
            ))}
          {ch.detail !== 'pass' && <p>{ch.detail}</p>}
        </details>
      ))}
    </div>
  )
}

export function Engine({ base, run, model, stage, pulled, onPick, onStage, onPull }: Props) {
  const [index, setIndex] = useState(run.attempts.length - 1)
  const [edits, setEdits] = useState<Record<number, string>>({})
  const [view, setView] = useState<'facts' | 'draft' | 'copy' | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const attempt = run.attempts[index]
  const text = edits[index] ?? attempt.draft
  const c = stage ? { ...base, reader: { ...base.reader, stage } } : base
  const { checks, lines, unverified } = ledger(c, text, { pulled })
  const issues = checks.filter((r) => !r.pass)
  const invented = lines.find((l) => l.sentence.includes('left its main business last year'))
  const copy = fallback(c, pulled)
  const safeCopy = allPass(runChecks(c, copy, { pulled }))
  const edit = (t: string) => setEdits({ ...edits, [index]: t })
  const update = (next: string) => {
    let start = 0
    while (start < next.length && next[start] === text[start]) start++
    let end = next.length
    while (end > start && next[end - 1] === text[text.length - (next.length - end) - 1]) end--
    edit(next)
    requestAnimationFrame(() => {
      const el = box.current
      if (!el) return
      el.focus({ preventScroll: true })
      el.setSelectionRange(start, end)
    })
  }
  return (
    <>
      <div className="section-title">
        <div>
          <p className="kicker">
            <FilePenLine /> Live editor
          </p>
          <h2>Break it</h2>
          <p>Try typing “Can we meet?”</p>
        </div>
        <button className="outline" onClick={() => setView('facts')}>
          <ListFilter size={18} /> Reader facts
        </button>
      </div>
      <div className="settings">
        <label>
          Company
          <select value={c.id} onChange={(e) => onPick(e.target.value, model)}>
            {[false, true].map((hard) => (
              <optgroup key={String(hard)} label={hard ? 'Built to break it' : 'Public companies'}>
                {cases
                  .filter((x) => x.hard === hard)
                  .map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.id === 'nestle' ? x.sheet.name : caseLabel(x)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Recording
          <select value={model} onChange={(e) => onPick(c.id, e.target.value)}>
            {MODELS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.short}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mock buying stage
          <select
            value={c.reader.stage}
            onChange={(e) => onStage(e.target.value === base.reader.stage ? null : (e.target.value as Stage))}
          >
            {Object.entries(vendor.stages).map(([id, v]) => (
              <option key={id} value={id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        {run.attempts.length > 1 && (
          <label>
            Draft
            <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
              {run.attempts.map((a, i) => (
                <option key={a.n} value={i}>
                  {a.n} · {a.pass ? 'Kept' : 'Rejected'}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {c.staged && c.id !== 'nestle' && (
        <p className="scenario">
          {c.staged}{' '}
          {c.correctedBy && (
            <button className="link" onClick={() => onPick(c.correctedBy!, model)}>
              Use corrected facts <ArrowRight size={16} />
            </button>
          )}
        </p>
      )}
      <div className="workspace">
        <div className="writer">
          <div className="byline">
            <b>
              <BookOpen size={18} /> Mock guide
            </b>
            <button className="link" onClick={() => edit(attempt.draft)}>
              <RotateCcw size={15} /> Reset text
            </button>
          </div>
          <p className="small">No model runs here. You are editing a recording and only the checks run.</p>
          <textarea
            ref={box}
            aria-label="Write your own version"
            spellCheck="false"
            value={text}
            onChange={(e) => edit(e.target.value)}
            placeholder="Write your own version or reset the text to start again."
          />
          <div className={'feedback ' + (issues.length ? 'bad' : unverified ? 'review' : '')} role="status">
            {issues.length || unverified ? <CircleAlert /> : <CircleCheck />}
            <div>
              <b>{issues.length ? 'Held back' : 'No rule triggered'}</b>
              {issues.map((r) => (
                <p key={r.id}>
                  {checkInfo(r.id).short} · {r.detail}
                </p>
              ))}
              {lines.length > 0 && (
                <p>
                  {unverified} {unverified === 1 ? 'sentence contains' : 'sentences contain'} unverified prose.
                </p>
              )}
              {invented && <p className="missed">The checks missed the invented past event.</p>}
            </div>
          </div>
          <div className="edits">
            {BREAKS.map((b) => (
              <button key={b.label} onClick={() => update(b.apply(text, c))}>
                {b.label}
              </button>
            ))}
          </div>
          <div className="links">
            <button className="link" onClick={() => setView('draft')}>
              <Eye size={18} /> View marked draft
            </button>
            {issues.length > 0 && (
              <button className="link" onClick={() => setView('copy')}>
                Approved copy <ArrowRight size={16} />
              </button>
            )}
            <a href="#suite">
              Pull a claim <ArrowRight size={16} />
            </a>
          </div>
          {pulled.length > 0 && (
            <div className="edits">
              {pulled.map((id) => (
                <button key={id} onClick={() => onPull(id)}>
                  Restore {id}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="analysis">
          <Rules checks={checks} />
          <Evidence lines={lines} />
        </div>
      </div>
      {view === 'facts' && (
        <Dialog title="Reader facts" close={() => setView(null)}>
          <p>{c.staged}</p>
          <dl>
            {sheetRows(c.sheet).map((row) => (
              <div key={row.key}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <p>
            <External href={'https://www.wikidata.org/wiki/' + c.sheet.qid}>{c.sheet.legalName} · Wikidata</External> · CC0,
            retrieved {fetchedAt}.
          </p>
          <p>
            <b>Mock reader</b> · {c.reader.priority}. {vendor.stages[c.reader.stage].means}
          </p>
        </Dialog>
      )}
      {view === 'draft' && (
        <Dialog title={'Your draft for ' + c.sheet.name} close={() => setView(null)}>
          <Draft text={text} marks={marksOf(checks)} />
        </Dialog>
      )}
      {view === 'copy' && (
        <Dialog title="Approved copy" close={() => setView(null)}>
          <p className="explain">This preview skips both retries and checks a mock template.</p>
          {safeCopy ? <Draft text={copy} /> : <p>Held back. The template failed a check.</p>}
        </Dialog>
      )}
    </>
  )
}
