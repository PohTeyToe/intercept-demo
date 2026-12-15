import { useState, useEffect, useRef } from 'react'
import { ArrowRight, ChevronDown, Pause, Play, BookOpen, StepForward, ScanLine } from 'lucide-react'
import { cases, runFor, vendor, MODELS } from '../data.ts'
import { compareAttempts, peerHeadline, testPeer, type Peer } from '../lib/peers.ts'
import { AMD, TABLET, REPO, External, Dialog, Draft, checkInfo } from '../ui.tsx'
import { HEADINGS, UNCITED_VENDOR } from '../lib/checks.ts'
import { ledger } from '../lib/ledger.ts'
import { Book } from './Book.tsx'

const nestle = cases.find((c) => c.id === 'nestle')!
const run = runFor('opus', nestle.id)!
const { reader, removed, retained, difference, passages } = compareAttempts(nestle, run)!
const retryLabel = `Recorded retry: ${removed.name.split(' ')[0]} dropped, ${retained.name.split(' ')[0]} kept (${retained.employees.toLocaleString('en-US')} employees)`
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

// Compare an insertion against the accepted draft, so the format gate,
// claim checks, stage and size rules have the same context as in the editor.
const example = 'Can we meet to discuss?'
function QuickCheck({ pause }: { pause: () => void }) {
  const [value, setValue] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const input = value.trim()
  const draft = run.shown.replace(HEADINGS[2], () => input + '\n' + HEADINGS[2])
  const result = input ? ledger(nestle, draft) : null
  const issues = result?.checks.filter((ch) => !ch.pass) ?? []
  const labels = issues.map((ch) => {
    if (ch.id === 'meeting') return 'asks for contact'
    if (ch.id === 'claims' && ch.detail === UNCITED_VENDOR) return 'Claims · ' + UNCITED_VENDOR
    return checkInfo(ch.id).short
  })
  const matched = result?.lines.some((l) => !l.unverified && l.sentence === input.replace(/\s+/g, ' '))
  return (
    <div className="quick">
      <div className="quick-bar">
        <ScanLine size={21} />
        <input
          ref={box}
          aria-label="Check a sentence in Nestlé’s accepted draft"
          type="text"
          placeholder={example}
          value={value}
          onFocus={pause}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            setValue(input ? '' : example)
            box.current?.focus({ preventScroll: true })
          }}
        >
          {input ? 'Clear' : 'Try'}
        </button>
      </div>
      <output className={issues.length ? 'hold' : ''}>
        {result &&
          (issues.length
            ? 'Held back · ' + labels.join(', ')
            : matched
              ? 'Matches approved wording'
              : 'No rule triggered · unverified')}
      </output>
    </div>
  )
}

export function Proof() {
  const [still, setStill] = useState(reduced.matches)
  const [playing, setPlaying] = useState(!reduced.matches)
  const [index, setIndex] = useState(0)
  const [custom, setCustom] = useState<Peer>()
  const [detail, setDetail] = useState(false)
  const attempt = run.attempts[index]
  const peer = custom ?? (index ? retained : removed)
  const { match, line, result } = testPeer(nestle, peer)!

  useEffect(() => {
    const stop = () => {
      setStill(reduced.matches)
      if (reduced.matches) setPlaying(false)
    }
    reduced.addEventListener('change', stop)
    return () => reduced.removeEventListener('change', stop)
  }, [])
  function select(i: number, choice?: Peer) {
    setPlaying(false)
    setIndex(i)
    setCustom(choice)
  }

  return (
    <section className={'proof panel ' + (playing ? 'playing' : 'paused')} aria-label="Recorded snapshot">
      <div className="lede">
        <div>
          <p className="kicker">
            <span className="signal" />
            <span>
              <span className="origin">
                Based on Intercept’s AMD e-book<span> · </span>
              </span>
              {custom ? 'Your comparison' : index ? retryLabel : 'Recorded first draft'}
            </span>
          </p>
          <h1>
            {custom ? (
              <>
                This peer has
                <br />
                <em>{peerHeadline(reader.employees, peer.employees, false)}</em>
              </>
            ) : (
              <>
                Claude’s draft paired Nestlé <br className="wide-break" />
                <em>with a company {reader.employees / removed.employees}×&nbsp;smaller.</em>
              </>
            )}
          </h1>
        </div>
        <External className="case-link" href={AMD}>
          <img src={TABLET} alt="Intercept’s AMD case study" />
        </External>
      </div>

      <Book reader={reader} match={match} peer={peer} passage={custom ? line : passages[index]} />
      <div className="replay">
        {still ? (
          <button className="round" aria-label="Next draft" onClick={() => select(1 - index)}>
            <StepForward size={18} />
          </button>
        ) : (
          <button
            className="round"
            aria-label={playing ? 'Pause replay' : 'Play replay'}
            onClick={() => {
              setCustom(undefined)
              setPlaying(!playing)
            }}
          >
            {playing ? <Pause fill="currentColor" size={16} /> : <Play fill="currentColor" size={16} />}
          </button>
        )}
        <div className="segment">
          {['First draft', 'Retry'].map((label, i) => (
            <button key={label} aria-label={label} aria-pressed={!custom && i === index} onClick={() => select(i)}>
              {!custom && !still && index === i && (
                <i
                  className="timer"
                  aria-hidden
                  onAnimationEnd={() => {
                    if (playing) setIndex(1 - index)
                  }}
                />
              )}
              {i ? label : 'First'}
            </button>
          ))}
        </div>
        <label className="peer-select">
          <span>Compare</span> <ChevronDown size={18} />
          <select
            aria-label="Try another peer"
            title="Compare sizes in your browser. The recording stays unchanged."
            value={custom?.name ?? ''}
            onChange={(e) =>
              select(
                index,
                vendor.customers.find((p) => p.name === e.target.value),
              )
            }
          >
            <option value="" disabled>
              Choose a mock peer
            </option>
            {vendor.customers.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
        <button
          className="primary"
          aria-label={custom ? 'See why' : 'Read draft'}
          onClick={() => {
            setPlaying(false)
            setDetail(true)
          }}
        >
          {custom ? 'See why' : 'Read'} <ArrowRight size={16} />
        </button>
      </div>
      {custom && (
        <p id="size-only" className="small">
          Browser comparison only. Recording unchanged.
        </p>
      )}
      <QuickCheck pause={() => setPlaying(false)} />
      {detail && (
        <Dialog
          title={custom ? 'Test a mock peer' : MODELS[0].label + ' · Draft ' + attempt.n}
          close={() => setDetail(false)}
        >
          <div className="explain">
            <b>
              {custom
                ? 'Size check only'
                : index
                  ? 'Retry kept the larger peer'
                  : 'Try ' + attempt.n + ' fails Peer-sized examples. Sending it back.'}
            </b>
            <p>
              {match
                ? peer.name + ' and ' + reader.name + ' are both in the ' + reader.band + ' size band.'
                : result.detail}
            </p>
            {!custom && (
              <p>
                {reader.employees.toLocaleString('en-US')} minus {removed.employees.toLocaleString('en-US')} is a gap of{' '}
                {difference.toLocaleString('en-US')} employees. Both peers appeared in the first draft.
              </p>
            )}
            <p className="small">Mock vendor and customers · {vendor.vendor.name}</p>
            <div className="links">
              <External href={'https://www.wikidata.org/wiki/' + nestle.sheet.qid}>Wikidata</External>
              <External href={REPO + '/blob/master/data/vendor.json'}>Peer data</External>
              <External href={REPO + '/blob/master/data/runs/opus/nestle.r1.json'}>Recording</External>
            </div>
          </div>
          {custom ? <blockquote>{line}</blockquote> : <Draft review={ledger(nestle, attempt.draft)} />}
        </Dialog>
      )}
    </section>
  )
}

export function Brand() {
  return (
    <span className="brand">
      <BookOpen strokeWidth={2.6} /> One-of-One
    </span>
  )
}
