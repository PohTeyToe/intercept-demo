// Every recorded snapshot, rechecked against the rules the visitor set. Same checks.ts as the page above.
import { useMemo } from 'react'
import { caseLabel, cases, MODELS, runs, vendor } from '../data.ts'
import { allPass, runChecks } from '../lib/checks.ts'
import type { Run, Stage } from '../lib/types.ts'

type Status = 'first' | 'retry' | 'fallback' | 'fails'
const shownRuns = MODELS.flatMap((m) => runs[m.key].r1)
const citeCount = new Map(vendor.claims.map((cl) => [cl.id, shownRuns.filter((r) => r.outcome !== 'fallback' && r.shown.includes(`[${cl.id}]`)).length]))
const LIBRARY = [...vendor.claims].sort((a, b) => citeCount.get(b.id)! - citeCount.get(a.id)! || a.id.localeCompare(b.id))
const caseOf = new Map(cases.map((c) => [c.id, c]))

type StageRule = { caseId: string; stage: Stage } | null

function statusOf(r: Run, pulled: string[], stage: StageRule): Status {
  const base = caseOf.get(r.caseId)!
  const staged = stage?.caseId === r.caseId
  const c = staged ? { ...base, reader: { ...base.reader, stage: stage.stage } } : base
  if ((pulled.length || staged) && r.outcome !== 'fallback' && !allPass(runChecks(c, r.shown, { pulled }))) return 'fails'
  return r.outcome === 'first-try' ? 'first' : r.outcome === 'after-retry' ? 'retry' : 'fallback'
}

const LEGEND: { s: Status; label: string }[] = [
  { s: 'first', label: 'passed first try' },
  { s: 'retry', label: 'passed on a retry' },
  { s: 'fallback', label: 'fell back' },
  { s: 'fails', label: 'fails your rules' },
]

export function Suite({
  pulled,
  stage,
  onPull,
  onOpen,
}: {
  pulled: string[]
  stage: StageRule
  onPull: (id: string) => void
  onOpen: (caseId: string, model: string) => void
}) {
  const grid = useMemo(
    () =>
      cases.map((c) => ({
        c,
        cells: MODELS.map((m) => {
          const r = runs[m.key].r1.find((x) => x.caseId === c.id)
          return { m, s: r ? statusOf(r, pulled, stage) : null }
        }),
      })),
    [pulled, stage],
  )
  const all = grid.flatMap((g) => g.cells).filter((x) => x.s)
  const failing = all.filter((x) => x.s === 'fails').length
  return (
    <div className="suite">
      <div className="suite-head">
        <p className="big" aria-live="polite">
          {pulled.length || stage ? (
            <>
              <b className="fails-n">{failing}</b> of {all.length} recorded snapshots fail your rules
              {pulled.length ? ` (${pulled.join(' and ')} pulled)` : ''}
              {stage ? ` (${caseOf.get(stage.caseId)!.sheet.name}’s reader set to ${vendor.stages[stage.stage].label})` : ''}.
            </>
          ) : (
            <>
              <b>{all.filter((x) => x.s !== 'fallback').length}</b> of {all.length} recorded snapshots ship. Pull a claim and the suite reruns.
            </>
          )}
        </p>
        <p className="small-print">
          {cases.length} cases ({cases.filter((c) => !c.hard).length} public companies, {cases.filter((c) => c.hard).length} built to break it), one recorded run
          per model. A failing snapshot would go back to the model, then to approved copy. Pick a company to open it above.
        </p>
      </div>
      <div className="library" role="group" aria-label="Claims library">
        {LIBRARY.map((cl) => (
          <button key={cl.id} className="pull" aria-pressed={pulled.includes(cl.id)} onClick={() => onPull(cl.id)} title={cl.text}>
            <b>{cl.id}</b> <span className="n">{citeCount.get(cl.id)}</span>
          </button>
        ))}
      </div>
      <p className="small-print">Each claim in the library, with how many recorded snapshots cite it.</p>
      <ul className="legend" aria-hidden>
        {LEGEND.map((l) => (
          <li key={l.s}>
            <i className={`st ${l.s}`} /> {l.label}
          </li>
        ))}
        <li className="models">
          {MODELS.map((m) => m.short).join(' · ')}
        </li>
      </ul>
      <ol className="grid">
        {grid.map(({ c, cells }, i) => (
          <li key={c.id}>
            <span className="co">{caseLabel(c)}</span>
            {cells.map(({ m, s }) =>
              s ? (
                <button
                  key={m.key}
                  className={`st ${s}`}
                  style={{ transitionDelay: `${i * 14}ms` }}
                  onClick={() => onOpen(c.id, m.key)}
                  aria-label={`${c.sheet.name}, ${m.short}: ${LEGEND.find((l) => l.s === s)!.label}. Open it above.`}
                  title={`${m.short}: ${LEGEND.find((l) => l.s === s)!.label}`}
                />
              ) : null,
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
