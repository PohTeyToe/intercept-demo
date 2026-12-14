import { useMemo, useState } from 'react'
import { LibraryBig, RotateCcw } from 'lucide-react'
import { caseLabel, cases, MODELS, runs, vendor } from '../data.ts'
import { allPass, runChecks } from '../lib/checks.ts'
import type { Stage } from '../lib/types.ts'

const topics: Record<string, string> = {
  'N-01': 'Regions',
  'N-02': 'Data review',
  'N-03': 'Storage',
  'N-04': 'Governance',
  'N-05': 'Survey',
  'N-06': 'Capacity',
  'N-07': 'Fees',
  'N-08': 'Lead time',
  'N-09': 'Training',
  'N-10': 'Hosting',
  'N-11': 'Budget',
  'N-12': 'Pilot',
  'N-13': 'Use cases',
  'N-14': 'Uptime',
  'N-15': 'Audit',
}
const recordings = MODELS.flatMap((m) => runs[m.key].r1)
const library = vendor.claims
  .map((cl) => ({
    ...cl,
    uses: recordings.filter((r) => r.shown.includes('[' + cl.id + ']')).length,
  }))
  .sort((a, b) => b.uses - a.uses)
const publicCount = cases.filter((c) => !c.hard).length
const labels = { first: 'First try', retry: 'Retry', held: 'Held back', fallback: 'Approved copy' }

type Props = {
  pulled: string[]
  stage: { caseId: string; stage: Stage } | null
  onPull: (id: string) => void
  onOpen: (caseId: string, model: string) => void
  reset: () => void
}

export function Suite({ pulled, stage, onPull, onOpen, reset }: Props) {
  const [chosen, setChosen] = useState(library[0])
  const [model, setModel] = useState(MODELS[0].key)
  const removed = pulled.includes(chosen.id)
  const books = useMemo(
    () =>
      MODELS.flatMap((m) =>
        cases.map((base) => {
          const r = runs[m.key].r1.find((rec) => rec.caseId === base.id)!
          const c = stage?.caseId === base.id ? { ...base, reader: { ...base.reader, stage: stage.stage } } : base
          const ok = allPass(runChecks(c, r.shown, { pulled }))
          const status: keyof typeof labels = !ok
            ? 'held'
            : r.outcome === 'after-retry'
              ? 'retry'
              : r.outcome === 'fallback'
                ? 'fallback'
                : 'first'
          return { model: m, status, c }
        }),
      ),
    [pulled, stage],
  )
  const held = books.filter((b) => b.status === 'held')
  const selected = books.filter((b) => b.model.key === model)

  return (
    <section className="panel section suite" id="suite">
      <div className="section-title">
        <div>
          <p className="kicker">
            <LibraryBig /> All drafts
          </p>
          <h2>Pull a claim</h2>
          <p>Take a line out of the mock guide. Which drafts need a rewrite?</p>
        </div>
        <button className="outline" onClick={reset}>
          <RotateCcw size={16} /> Reset rules
        </button>
      </div>
      <div className="withdraw">
        <div>
          <label>
            Mock claims library
            <select value={chosen.id} onChange={(e) => setChosen(library.find((cl) => cl.id === e.target.value)!)}>
              {library.map((cl) => (
                <option key={cl.id} value={cl.id}>
                  {pulled.includes(cl.id) ? '× ' : ''}
                  {cl.customer ?? topics[cl.id]} · {cl.uses} drafts · {cl.id}
                </option>
              ))}
            </select>
          </label>
          <blockquote className={removed ? 'struck' : ''}>{chosen.text}</blockquote>
          <button className="primary" onClick={() => onPull(chosen.id)}>
            {removed ? 'Restore claim' : 'Pull claim'}
          </button>
        </div>
        <div className="tally" role="status">
          <strong key={held.length}>{held.length}</strong>
          <span>of {books.length} saved drafts held back</span>
          <p className="small">
            Both Claude models · {cases.length} cases
            <br />
            {publicCount} real companies · {cases.length - publicCount} built to break it
          </p>
        </div>
      </div>
      {(pulled.length > 0 || stage) && (
        <div className="edits">
          {stage && (
            <span>
              {cases.find((c) => c.id === stage.caseId)!.sheet.name} · {vendor.stages[stage.stage].label}
            </span>
          )}
          {pulled.map((id) => (
            <button key={id} onClick={() => onPull(id)}>
              Restore {id}
            </button>
          ))}
        </div>
      )}
      <div className="shelf-tools">
        <div className="segment">
          {MODELS.map((m) => (
            <button key={m.key} aria-pressed={model === m.key} onClick={() => setModel(m.key)}>
              {m.short}
            </button>
          ))}
        </div>
        <div className="legend">
          {Object.entries(labels).map(([key, v]) => (
            <span key={key} className={key}>
              {v} · {selected.filter((b) => b.status === key).length}
            </span>
          ))}
        </div>
      </div>
      <div className="shelf">
        {selected.map(({ status, c }, i) => (
          <button
            key={c.id}
            className={status}
            style={{ transitionDelay: i * 8 + 'ms' }}
            onClick={() => onOpen(c.id, model)}
            aria-label={'Open ' + caseLabel(c) + ', ' + labels[status]}
            title={caseLabel(c) + ' · ' + labels[status]}
          >
            <span>
              {c.sheet.name}
              {c.id === 'asml-corrected' ? ' · new' : c.id === 'asml' ? ' · old' : ''}
            </span>
          </button>
        ))}
      </div>
      <p className="small">
        Open a book to edit its recorded draft. Stage changes apply to the selected company. Your typing stays in the editor.
      </p>
    </section>
  )
}
