import amd from '../data/amd.json'
import { Fragment, useEffect, useRef } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { CHECKS } from './lib/checks.ts'
import { BACKING, type Ledger } from './lib/ledger.ts'

export const checkInfo = (id: string) => CHECKS.find((c) => c.id === id)!

type Line = Ledger['lines'][number]

export function Sentence({ line }: { line: Line }) {
  return (
    <>
      {line.values.map(({ field, start, end }, i) => (
        <Fragment key={start}>
          {line.sentence.slice(line.values[i - 1]?.end ?? 0, start)}
          <u title={field}>{line.sentence.slice(start, end)}</u>
        </Fragment>
      ))}
      {line.sentence.slice(line.values.at(-1)?.end ?? 0)}
    </>
  )
}

export function ReviewNote({ review }: { review: Ledger }) {
  const count = review.unverified
  if (!review.lines.length) return null
  return (
    <p className="review-note">
      {count} {count === 1 ? 'sentence contains' : 'sentences contain'} unverified prose.
      {count > 0 && ' Underlines show matched values. The code hasn’t verified the rest. A person must read it.'}
      {review.lines.some((l) => l.recorded && l.values.length > 0) && ' Unchanged lines keep their original highlights.'}
    </p>
  )
}

export function Draft({ review }: { review: Ledger }) {
  if (!review.blocks.length) return <p className="empty">Nothing written yet.</p>
  return (
    <div className="draft">
      <ReviewNote review={review} />
      {review.blocks.map((line, i) => {
        if (line.heading) return <h3 key={i}>{line.sentence.slice(3)}</h3>
        return (
          <p key={i} className={line.backing}>
            <small>
              {BACKING[line.backing]}
              {[...line.flags].map((id) => ' · ' + checkInfo(id).short)}
            </small>
            {line.unverified || line.flags.size ? (
              <mark data-unverified={line.unverified}>
                <Sentence line={line} />
              </mark>
            ) : (
              <Sentence line={line} />
            )}
          </p>
        )
      })}
    </div>
  )
}

export const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : 'n/a')
export const secs = (s: number) => (Number.isFinite(s) ? `${s < 10 ? s.toFixed(1) : Math.round(s)} s` : 'n/a')

export const REPO = 'https://github.com/PohTeyToe/intercept-demo'
export const AMD = amd.url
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
