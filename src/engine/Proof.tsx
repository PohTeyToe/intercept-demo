import { useState, useEffect } from 'react'
import { ArrowDown, ArrowRight, Check, ChevronDown, Pause, Play, Undo2, BookOpen, StepForward } from 'lucide-react'
import { cases, runFor, vendor, MODELS } from '../data.ts'
import { compareAttempts, peerHeadline, testPeer, type Peer } from '../lib/peers.ts'
import { AMD, TABLET, REPO, External, Dialog, Draft } from '../ui.tsx'
import { ledger } from '../lib/ledger.ts'
import { Book } from './Book.tsx'

const nestle = cases.find((c) => c.id === 'nestle')!
const run = runFor('opus', nestle.id)!
const { reader, removed, retained, difference, passages } = compareAttempts(nestle, run)!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

export function Proof() {
  const [still, setStill] = useState(reduced.matches)
  const [playing, setPlaying] = useState(!reduced.matches)
  const [index, setIndex] = useState(0)
  const [custom, setCustom] = useState<Peer>()
  const [detail, setDetail] = useState(false)
  const attempt = run.attempts[index]
  const peer = custom ?? (index ? retained : removed)
  const firstStaff = removed.employees.toLocaleString('en-US')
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
    <section className={'proof panel ' + (playing ? 'playing' : 'paused')} aria-label="Recorded e-book example">
      <div className="lede">
        <div>
          <p className="kicker">
            <span className="signal" />
            {custom ? 'Your comparison' : 'Recorded retry'} <span>/</span> Mock peer
          </p>
          <h1>
            {custom ? (
              <>
                This peer has
                <br />
                <em>{peerHeadline(reader.employees, peer.employees, false)}</em>
              </>
            ) : index ? (
              <>
                Claude’s retry dropped
                <br />
                <em>Nestlé’s {firstStaff}-person peer.</em>
              </>
            ) : (
              <>
                Claude’s e-book paired Nestlé
                <br />
                <em>with a {firstStaff}-person peer.</em>
              </>
            )}
          </h1>
          <p className="fiction">The vendor and both peers are fictional.</p>
        </div>
        <External className="case-link" href={AMD}>
          <img src={TABLET} alt="AMD's personalized e-book on a tablet" />
          <span>
            Intercept’s AMD
            <br /> case study
          </span>
        </External>
      </div>

      <Book reader={reader} match={match} peer={peer} passage={custom ? line : passages[index]} />
      <div className="verdict" aria-live={playing ? 'off' : 'polite'}>
        {match ? <Check /> : <Undo2 />}
        {custom
          ? match
            ? 'Fits Nestlé’s size range.'
            : 'Outside Nestlé’s range.'
          : index
            ? 'Oakridge stayed in.'
            : difference.toLocaleString('en-US') + ' fewer employees.'}
        <button
          className="link"
          onClick={() => {
            setPlaying(false)
            setDetail(true)
          }}
        >
          {custom ? 'See why' : 'Read draft'} <ArrowRight size={16} />
        </button>
      </div>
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
            <button key={label} aria-pressed={!custom && i === index} onClick={() => select(i)}>
              {!custom && !still && index === i && (
                <i
                  className="timer"
                  aria-hidden
                  onAnimationEnd={() => {
                    if (playing) setIndex(1 - index)
                  }}
                />
              )}
              {label}
            </button>
          ))}
        </div>
        <label className="peer-select">
          <span>Try another peer</span> <ChevronDown size={18} />
          <select
            aria-label="Try another peer"
            aria-describedby="size-only"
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
        <a className="primary" href="#break">
          Break it <ArrowDown size={18} />
        </a>
      </div>
      <p id="size-only" className="small">
        Your browser compares sizes. Recording unchanged.
      </p>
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
