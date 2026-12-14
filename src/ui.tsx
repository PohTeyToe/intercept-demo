import { useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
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
export function Draft({ text, marks = [] }: { text: string; marks?: { span: string; label: string }[] }) {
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
        return b.head != null ? (
          <h3 key={i}>{b.head}</h3>
        ) : (
          <p key={i}>
            <Inline text={b.para!} marks={marks} />
          </p>
        )
      })}
    </div>
  )
}

export const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : 'n/a')
export const secs = (s: number) => (Number.isFinite(s) ? `${s < 10 ? s.toFixed(1) : Math.round(s)} s` : 'n/a')

export const REPO = 'https://github.com/PohTeyToe/intercept-demo'
export const AMD = 'https://interceptgroup.com/our-work/one-of-one/'
export const TABLET = 'https://interceptgroup.com/assets/tpl/case-study/hero/amd-one-of-one-1600.webp'

export function External({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={16} />
    </a>
  )
}

export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const box = ref.current!
    box.showModal()
    return () => box.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="round" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
