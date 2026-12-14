import research from '../../data/watchtower.json'

// The spread is an illustration. Headcounts and the decision live in the HTML
// captions so the same comparison works at phone size and with a screen reader.
const repeat = (n: number) => Array.from({ length: n }, (_, i) => i)

function Paper() {
  return (
    <svg className="paper" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="binding" x2="0" y2="1">
          <stop stopColor="#ff4eaa" />
          <stop offset=".8" stopColor="#c70070" />
          <stop offset="1" stopColor="#8d064f" />
        </linearGradient>
        <linearGradient id="page">
          <stop stopColor="#fffafb" />
          <stop offset=".12" stopColor="#fff" />
          <stop offset=".74" stopColor="#fffefc" />
          <stop offset=".94" stopColor="#f9f5f2" />
          <stop offset=".985" stopColor="#e6dfdf" />
          <stop offset="1" stopColor="#cfc6cf" />
        </linearGradient>
        <path id="leaf" d="M500 116 Q451 94 315 103 L82 119 Q70 120 68 125 L17 329 Q14 338 25 338 L294 324 Q434 317 500 357Z" />
        <g id="half">
          <path fill="url(#binding)" d="M501 130L67 125L3 355 Q0 365 12 365L336 349 Q422 348 473 376Q477 389 501 389Z" />
          {repeat(6).map((i) => (
            <use
              key={i}
              href="#leaf"
              transform={`translate(0 ${(6 - i) * 3.5})`}
              fill={i % 2 ? '#faf6ee' : '#e1d8d3'}
              stroke="#c9bbc5"
            />
          ))}
          <use href="#leaf" fill="url(#page)" />
          <path d="M80 139L41 315M70 319Q314 302 389 309" stroke="#eddde3" fill="none" />
        </g>
      </defs>
      <use href="#half" />
      <use href="#half" transform="translate(1000 0) scale(-1 1)" />
      <path d="M563 353L597 348L607 398L586 389L571 400Z" fill="#d90588" />
      <path d="M563 353L597 348L601 362Z" fill="#9f0057" />
    </svg>
  )
}

function Trees({ x, y, n, scale = 1 }: { x: number; y: number; n: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {repeat(n).map((i) => (
        <g key={i} transform={`translate(${i * 17} ${(i % 3) * 4}) scale(${[0.75, 1.12, 0.9, 0.63, 1][i % 5]})`}>
          <path d="M0 0h3v-14H0z" fill="#433054" />
          <path d="M-12 -7L1 -47L14 -7Z" fill={['#006d6c', '#0b4b62', '#009478'][i % 3]} />
          <path d="M-12 -7L1 -47V-7Z" fill="#48c673" opacity=".8" />
        </g>
      ))}
    </g>
  )
}

function Block({
  x,
  y,
  w,
  h,
  tone,
  rows,
  sign,
}: {
  x: number
  y: number
  w: number
  h: number
  tone: 'berry' | 'blue' | 'ivory' | 'glass'
  rows: number
  sign?: string
}) {
  const [front, side, glass, roof] = {
    berry: ['#ef4264', '#a2185c', '#76204b', '#ffb497'],
    blue: ['#5583e4', '#30469a', '#132e68', '#b6e5ff'],
    glass: ['#79d9fa', '#4987c7', '#165189', '#d5f5ff'],
    ivory: ['#fff2d9', '#d6a4a6', '#303467', '#fffbf3'],
  }[tone]
  return (
    <g transform={`translate(${x} ${y - h})`}>
      <path d={`M0 0l18 -9h${w}l-18 9Z`} fill={roof} />
      <path d={`M${w} 0l18 -9v${h}l-18 9Z`} fill={side} />
      <rect width={w} height={h} fill={front} />
      {repeat(rows).map((i) => (
        <g key={i} transform={`translate(0 ${8 + ((h - 8) / rows) * i})`}>
          <rect x="5" width={w - 10} height={((h - 10) / rows) * 0.57} fill={glass} />
          {repeat(Math.floor((w - 8) / 10)).map((j) => (
            <rect key={j} x={12 + j * 10} width="3" height={((h - 10) / rows) * 0.64} fill={front} />
          ))}
          <path d={`M${w + 4} -2l10 -5v${((h - 10) / rows) * 0.57}l-10 5Z`} fill={glass} opacity=".65" />
        </g>
      ))}
      {sign && (
        <g>
          <rect x="0" width={w} height="28" fill={front} />
          <text x={w / 2} y="20" textAnchor="middle" fontSize="18" letterSpacing="-.8" fill="white" fontWeight="700">
            {sign}
          </text>
        </g>
      )}
    </g>
  )
}

function Turbine({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-1 0L-5 110H5L1 0Z" fill="white" stroke="#8995c0" />
      <g className="rotor">
        {[0, 120, 240].map((angle) => (
          <path key={angle} transform={`rotate(${angle})`} d="M0 0 Q-6 -24 0 -61 Q7 -12 0 0" fill="white" stroke="#808ab8" />
        ))}
        <circle r="5" fill="#334781" />
      </g>
    </g>
  )
}

function Scene({ name, size, reader = false }: { name: string; size: string; reader?: boolean }) {
  const big = size === 'XL' || size === 'L'
  const energy = name.startsWith('Oakridge')
  return (
    <svg className={'pop ' + (reader ? 'reader' : 'peer')} viewBox="0 0 460 260" aria-hidden>
      <defs>
        <linearGradient id={reader ? 'dawn' : 'sky'} x2="0" y2="1">
          <stop stopColor={reader ? '#ff9b7c' : '#76c5f9'} />
          <stop offset="1" stopColor={reader ? '#ffe5a3' : '#e6fdff'} />
        </linearGradient>
      </defs>
      <circle cx={reader ? 288 : 248} cy="126" r={big ? 116 : 88} fill={reader ? 'url(#dawn)' : 'url(#sky)'} />
      <g fill="none" stroke="#30314e" strokeWidth="2" strokeLinecap="round">
        <path d="M99 67q6 -1 9 5q1 -7 7 -8m15 -27q7 0 9 5q2 -6 8 -6m243 41q6 -2 10 4q0 -5 6 -7" />
      </g>
      {reader ? (
        <>
          <path fill="#a198e9" d="M39 190L107 94L135 118L201 36L247 109L309 58L419 191Z" />
          <path fill="#6b5abb" d="M201 36L180 105L148 103L160 138L111 181L135 118ZM309 58L248 109L265 131Z" />
          <path fill="#fff" d="M201 36L170 74L192 65L201 83L210 66L227 78ZM309 58L282 80L301 78L315 98L321 75L335 89Z" />
        </>
      ) : (
        <path d="M27 195Q110 82 197 160Q280 76 354 132Q418 142 428 206Z" fill="#7cabe1" />
      )}
      <path d="M26 201Q88 130 202 190Q330 126 429 203L269 231Z" fill="#6cc576" />
      <path d="M7 216L60 184L396 181L451 211L386 239L118 246Z" fill="#00a58c" />
      <path d="M7 216L125 227L386 217L451 211L386 239L118 246Z" fill="#94da61" />
      <Trees x={53} y={198} n={7} scale={1.18} />
      <Trees x={324} y={197} n={6} scale={1.06} />
      {energy && (
        <>
          <Turbine x={93} y={76} />
          <Turbine x={334} y={64} />
        </>
      )}
      {reader ? (
        <>
          {[119, 151, 183].map((x, i) => (
            <g key={x} transform={`translate(${x} ${58 - i * 6})`}>
              <path d="M-3 110L0 0H15L18 110Z" fill="#ffeeda" />
              <path d="M0 8H15M-1 32H16M-2 56H17" stroke="#e82850" strokeWidth="13" />
              <path d="M10 0H15L18 110H10Z" fill="#562269" opacity=".25" />
              <ellipse cx="7.5" rx="7.5" ry="2" fill="#632052" />
            </g>
          ))}
          <Block x={214} y={182} w={132} h={95} tone="ivory" rows={6} />
          <Block x={80} y={211} w={91} h={74} tone="berry" rows={4} />
          <Block x={167} y={215} w={114} h={102} tone="berry" rows={5} sign={name} />
          <Block x={285} y={210} w={71} h={59} tone="ivory" rows={4} />
          <path d="M308 82V24" stroke="#383052" strokeWidth="2" />
          <path fill="#f32651" d="M309 24c11 -7 25 7 39 0v24c-14 7 -28 -7 -39 0Z" />
          <path d="M326 29v15m-8 -7h16" stroke="white" strokeWidth="5" />
        </>
      ) : (
        <>
          {big && (
            <>
              <Block x={163} y={191} w={78} h={size === 'XL' ? 127 : 83} tone="glass" rows={7} />
              <Block x={243} y={196} w={59} h={101} tone="blue" rows={6} />
              <Block x={295} y={203} w={62} h={55} tone="glass" rows={3} />
            </>
          )}
          <g transform={size === 'S' ? 'translate(74 58) scale(.7)' : size === 'M' ? 'translate(23 20) scale(.9)' : ''}>
            <Block x={129} y={205} w={104} h={size === 'L' ? 75 : 64} tone="blue" rows={4} />
            <Block x={223} y={215} w={85} h={big ? 72 : 43} tone="ivory" rows={big ? 4 : 2} />
            <path d="M166 205v-24h25v24zm82 10v-23h33v23Z" fill="#223263" />
            <path d="M185 141v-34M176 118h18m-15 -5h12" stroke="#25355b" strokeWidth="2" />
            <circle cx="185" cy="105" r="3" fill="#fd297e" />
          </g>
        </>
      )}
      <path d="M66 226L396 218L376 229L93 238Z" fill="#645f82" />
      <path d="M84 232L386 223" stroke="#fff" strokeDasharray="8 6" strokeWidth="1.5" />
      <g className="truck" transform="rotate(-1)">
        <path d="M139 209h36v19h-36Z" fill="white" />
        <path d="M175 213h10l6 7v8h-16Z" fill={reader ? '#ea235c' : '#384fd6'} />
        <path d="M178 215h6l4 5h-10Z" fill="#fff" />
        <circle cx="148" cy="228" r="4" fill="#1c2232" />
        <circle cx="184" cy="228" r="4" fill="#1c2232" />
      </g>
      <Trees x={36} y={220} n={reader ? 4 : 6} />
      <Trees x={365} y={217} n={4} scale={0.9} />
      <Trees x={275} y={222} n={2} scale={0.56} />
    </svg>
  )
}

function Research() {
  const peers = research.reasons.find((r) => r.check === 'peers')!
  return (
    <p id="size-reason" className="research">
      <strong>{peers.share}%</strong> of {research.conversations.toLocaleString('en-US')} buyer conversations flagged {peers.reason}.{' '}
      <a href={research.url + '#why-buyers-ignore-vendor-content'} target="_blank" rel="noreferrer">
        Intercept Watchtower
      </a>
    </p>
  )
}

type Caption = { name: string; employees: number; year?: number; band: string }

export function Book({
  reader,
  peer,
  match,
  passage,
}: {
  reader: Caption
  peer: Caption
  match: boolean
  passage: string
}) {
  return (
    <div className="book">
      <Paper />
      <Scene name={reader.name} size={reader.band} reader />
      <Scene key={peer.name} name={peer.name} size={peer.band} />
      {[reader, peer].map((co, i) => (
        <div className={'caption side' + i} key={co.name}>
          <b>{co.name}</b>
          {i === 1 && <small>Mock peer &amp; vendor</small>}
          <span>
            {co.employees.toLocaleString('en-US')} employees{co.year && ' · ' + co.year}
          </span>
          {i === 0 ? (
            <Research />
          ) : (
            <q key={passage} className={match ? 'accepted' : 'struck-out'}>
              {match ? passage : <s>{passage}</s>}
            </q>
          )}
        </div>
      ))}
      <svg className="reason-arrow" viewBox="0 0 180 40" aria-hidden>
        <path d="M3 6Q67 64 175 9m-14 0h15l-8 13" />
      </svg>
      <div aria-describedby="size-reason" key={peer.name + '-ink'} className={'ink ' + (match ? 'yes' : 'no')}>
        {match ? 'Size match' : peer.employees > reader.employees ? 'Too big' : 'Too small'}
        <svg viewBox="0 0 140 60" aria-hidden>
          <path d="M110 5 C50 -3 4 12 4 33S75 65 116 48S133 5 81 10" />
        </svg>
      </div>
    </div>
  )
}
