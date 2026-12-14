import type { ReactNode } from 'react'
import { CHECKS } from './lib/checks.ts'
import type { CheckResult } from './lib/types.ts'
import { vendor } from './data.ts'

export const checkInfo = (id: string) => CHECKS.find((c) => c.id === id)!

const claimText = new Map(vendor.claims.map((c) => [c.id, c.text]))
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Each failing span with the short name of the check that caught it. Longest first, so a sentence wins over a word inside it. */
export function marksOf(checks: CheckResult[]): { span: string; label: string }[] {
  const out = new Map<string, string>()
  for (const c of checks) if (!c.pass) for (const s of c.spans) if (s.length > 1 && !out.has(s)) out.set(s, checkInfo(c.id).short)
  return [...out].map(([span, label]) => ({ span, label })).sort((a, b) => b.span.length - a.span.length)
}

/** One paragraph with failing spans marked and claim ids shown as small tags. */
function Inline({ text, marks }: { text: string; marks: { span: string; label: string }[] }) {
  const byText = new Map(marks.map((m) => [m.span, m.label]))
  const re = new RegExp(`(${[...marks.map((m) => escapeRe(m.span)), '\\[N-\\d{2}\\][.,;:]?'].join('|')})`, 'g')
  const out: ReactNode[] = []
  text.split(re).forEach((piece, i) => {
    if (!piece) return
    const label = byText.get(piece)
    if (label) {
      out.push(
        <mark key={i} data-check={label}>
          <Inline text={piece} marks={[]} />
        </mark>,
      )
    } else if (/^\[N-\d{2}\][.,;:]?$/.test(piece)) {
      const id = piece.slice(1, 5)
      out.push(
        <span key={i} className="nw">
          <span className="cite" title={claimText.get(id) ?? 'Not in the claims library'}>
            {id}
          </span>
          {piece.slice(6)}
        </span>,
      )
    } else out.push(piece)
  })
  return <>{out}</>
}

/** A snapshot draft: markdown headings and paragraphs, failing spans marked. */
export function Draft({ text, marks = [], caret = false }: { text: string; marks?: { span: string; label: string }[]; caret?: boolean }) {
  if (!text.trim()) return <p className="empty">Nothing written yet.</p>
  const blocks: { head?: string; para?: string }[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ para: para.join(' ') })
    para = []
  }
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (t.startsWith('#')) {
      flush()
      blocks.push({ head: t.replace(/^#+\s*/, '') })
    } else if (!t) flush()
    else para.push(t)
  }
  flush()
  return (
    <div className="draft">
      {blocks.map((b, i) => {
        const last = i === blocks.length - 1
        return b.head != null ? (
          <h3 key={i}>
            {b.head}
            {caret && last && <span className="caret" aria-hidden />}
          </h3>
        ) : (
          <p key={i}>
            <Inline text={b.para!} marks={marks} />
            {caret && last && <span className="caret" aria-hidden />}
          </p>
        )
      })}
    </div>
  )
}

export const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : 'n/a')
export const secs = (s: number) => (Number.isFinite(s) ? `${s < 10 ? s.toFixed(1) : Math.round(s)} s` : 'n/a')
