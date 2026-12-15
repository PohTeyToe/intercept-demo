import { unquote } from './sentences.ts'
import { COUNTRIES } from './countries.ts'

// Lexical rules consume whole words. A failed parse never becomes a
// partial invitation. The parser records syntax, not who is attending.
const either = (...parts: string[]) => '(?:' + parts.join('|') + ')'
const start = (...parts: string[]) => new RegExp('^' + either(...parts) + '(?= |$)', 'iu')
const number = /(?:a few|five|ten|fifteen|twenty|thirty|sixty|\d{1,3})/.source
const duration = either(number + ' (?:short )?minutes?', 'half an hour', 'an hour', 'a quarter of an hour')
const weekday = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)'
const month = '(?:january|february|march|april|may|june|july|august|september|october|november|december)'
const day = /\d{1,2}(?:st|nd|rd|th)?/.source
const date = either(month + ' ' + day, day + ' (?:of )?' + month, /\d{4}-\d\d?-\d\d?|\d\d?\/\d\d?(?:\/\d{2,4})?/.source)
const time = either(
  '(?:today|tomorrow|in the|(?:(?:on|next|this) )?' + weekday + ') (?:morning|afternoon|evening)',
  'now|today|tomorrow|tonight|later|soon',
  '(?:this|next) (?:week|month|quarter|year|weekend|morning|afternoon|evening|' + weekday + ')',
  '(?:on )?(?:' + weekday + '|' + date + ')(?:,? [0-9]{4})?',
  /(?:at )?\d{1,2}(?::\d\d)? ?[ap]m|at (?:noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}(?::\d\d)?)/
    .source,
  /in (?:a|one|two|three|four|five|six|a few|\d+) (?:hours?|days?|weeks?|months?)/.source,
)
const when = time + '(?: ' + time + ')?'
const appointment = start('(?:for )?' + when)
const medium = start(
  /(?:over|via|by|on) (?:zoom|teams|google meet|phone|video|the phone|a (?:video )?call)|in person|over coffee/.source,
)
const coffee = start('for coffee')
const setting = start(
  'in (?:' + Object.keys(COUNTRIES).join('|') + ')',
  'at (?:your|our) office',
  '(?:before|after|over) (?:breakfast|lunch|dinner)',
)

const role =
  '(?:(?:technical|product|sales|solutions|security|support|engineering) )?(?:team|people|specialist|lead|engineer|consultant|manager|advisor|representative)'
const person = either('me|us|you|northwind', '(?:our|my|your|the) ' + role, 'an? ' + role)
const participant = start('(?:with|for) (' + person + ')')
const adjective = either(
  'short|quick|brief|introductory|planning|live|informal|discovery|phone|video|technical|private|product|free|one-on-one|one-to-one|follow-up',
  number + '-minute',
)
const noun =
  '(?:meeting|call|chat|demo|demonstration|walkthrough|discussion|conversation|consultation|catch-up|sync|intro)'
const event = start('(an?|another|some|the|our|your) (?:' + adjective + ' ){0,2}(' + noun + ')')
const eventVerb = start('book|schedule|set up|arrange|reserve|have|grab|take|join|see|hop on|jump on|pencil in')
const timeVerb = start('book|schedule|arrange|reserve|have|take|spare|grab|set aside|find|put')
const slotVerb = start('pick|select|choose')
const slot = start('a (?:meeting |time )?slot')
const quantity = start('(' + duration + ')(?: of (your|my|our) time)?', '(?:some |a )?time')
const calendar = start('on (my|our|your) calendar')
const verb = start('meet|talk|speak|chat|connect|sync up|catch up|get together|call|get in touch')
const direct = start('(meet|call|contact|talk to|speak to|chat to|reach out to|join) (' + person + ')')
const through = start('through')
const presentation = start('(show|walk) (' + person + ')')
const content = start('it|this|(?:the|our|your) [a-z]+')
const bridge = start('(?:for|to (?:book|schedule|arrange|set up))')
const arrangeContact = start('(?:find|book|schedule|arrange) (?:a )?time to')
const pencil = start('(pencil) (' + person + ') in')
const personalNote = start('(drop) (' + person + ') a line')
const topic =
  '(?:(?:the|your|our|this) )?(?:ai |project |training |product )?(?:pricing|costs?|budget|timing|scope|access|training|options|risk|next steps|requirements|needs|questions|goals|pilot|rollout|proposal|draft|project|review|plan|roadmap|strategy|timeline|product|results|findings)'
const purpose = start(
  '(?:(?:to (?:discuss|talk about|talk through|go over|review|walk through|show you)|about|regarding) (?:this|it|' +
    topic +
    ')|to discuss|to talk it through|to walk you through it|to connect|to catch up)',
)

// Nominal questions and verbal requests share the same event parser.
// A duration in an availability question is not a scheduled date.
const availability = start(
  "(?:(?:when )?are you|let me know when you(?:'re| are)) (?:free|available)(?: (" + when + '))? for',
  '(?:do you have|(?:can|could) you spare) (?:time|' +
    duration +
    ')(?: (' +
    when +
    '))? for(?= (?:an?|another|some|the|your|our) )',
  'got time for|would you be (?:open to|interested in)|would you like(?! to )',
)
const dateQuestion = start('(?:would|could|does) (' + when + ') (?:work|suit you) for')
const possible = start('is|would|could')
const ending = start('possible|work(?: for you)?|suit you|be helpful|be possible')
const inclusive = start("(?:when )?(?:can we|could we|shall we|should we|let's|let us|how about we)")
const preference = start('(?:do you )?want to|would you like to|care to|(?:when )?are you (?:available|free) to')
const modal = '(?:can|could|shall|may|would|will|should|might)'
const question = start(modal + ' (?:you|your team)')
const offer = start(
  modal + ' (?:i|we)',
  "(?:i|we|our team)(?: would| could| can| will|'d|'ll)(?: (?:love|like|be happy|be glad) to)?",
  "(?:i'm )?(?:happy|glad) to|let me",
)
const polite = start('please')

type Frame = 'inclusive' | 'preference' | 'availability' | 'feasibility' | 'offer' | 'question' | 'command'
type Request = {
  frame: Frame
  action: string
  object?: string
  partner?: string
  event?: { article: string; noun: string }
  quantity?: { duration?: string; owner?: string }
  calendar?: string
  timed: boolean
  medium: boolean
  setting: boolean
  tail: string
}

function parse(text: string): Request | undefined {
  let rest = text
  function take(rule: RegExp) {
    const m = rule.exec(rest)
    if (m) rest = rest.slice(m[0].length).trimStart()
    return m
  }

  function readEvent() {
    const match = take(event)
    if (match) return { article: match[1], noun: match[2] }
  }
  const available = take(availability)
  const date = !available && take(dateQuestion)
  let frame: Frame
  let needsEnding = false
  if (available) frame = 'availability'
  else if (date) frame = 'feasibility'
  else if (take(inclusive)) frame = 'inclusive'
  else if (take(preference)) frame = 'preference'
  else if (take(question)) frame = 'question'
  else if (take(offer)) frame = 'offer'
  else if (take(possible)) {
    frame = 'feasibility'
    needsEnding = true
  } else {
    take(polite)
    frame = 'command'
  }
  const r: Request = {
    frame,
    action: '',
    timed: !!(date || available?.[1] || available?.[2]),
    medium: false,
    setting: false,
    tail: '',
  }
  if (frame === 'availability' || frame === 'feasibility') {
    r.event = readEvent()
    if (!r.event) return
  } else {
    const transitive = take(presentation) ?? take(direct) ?? take(pencil) ?? take(personalNote)
    if (transitive) {
      r.action = transitive[1]
      r.object = transitive[2]
      if (r.action === 'walk' || r.action === 'show') {
        if (r.action === 'walk' && !take(through)) return
        r.event = readEvent()
        if (!r.event && !take(content)) return
      } else if (take(bridge)) {
        r.event = readEvent()
        if (!r.event) return
      } else if (r.action === 'join') return
    } else {
      const prefix = take(arrangeContact)
      const act = take(verb)
      if (act) r.action = act[0]
      else {
        if (prefix) return
        const booking = take(eventVerb) ?? take(timeVerb) ?? take(slotVerb)
        if (!booking) return
        r.action = booking[0]
        if (eventVerb.test(r.action)) r.event = readEvent()
        if (!r.event) {
          const amount = slotVerb.test(r.action) ? take(slot) : timeVerb.test(r.action) && take(quantity)
          if (!amount) return
          r.quantity = { duration: amount[1], owner: amount[2] }
          r.calendar = take(calendar)?.[1]
        }
      }
    }
  }

  while (rest) {
    if (!r.timed && take(appointment)) r.timed = true
    else if (!r.medium && (take(medium) || (r.action === 'meet' && take(coffee)))) r.medium = true
    else if (!r.setting && take(setting)) r.setting = true
    else if (needsEnding && take(ending)) needsEnding = false
    else {
      if (r.tail) return
      const guest = !r.partner && take(participant)
      if (guest) r.partner = guest[1]
      else {
        const clause = take(purpose)
        if (!clause) return
        r.tail = clause[0]
      }
    }
  }
  if (!needsEnding) return r
}

// The only decision about participants and whether this is an invitation.
// A pronoun in the topic or time is never a participant.
function isInvitation(r: Request) {
  const { frame, action, event, quantity, calendar, tail, timed, medium } = r
  let writer = false
  let reader = false
  for (const object of [r.object, r.partner]) {
    if (!object) continue
    if (/^(?:me|us|northwind|(?:my|our) .+)$/.test(object)) writer = true
    else if (object === 'you' || object === 'your team') reader = true
    else return false
  }

  const presenting = action === 'show' || action === 'walk'
  if (event) {
    const { article, noun } = event
    const indefinite = /^(?:a|an|another|some)$/.test(article)
    if (article === 'your' || (!indefinite && !timed && !(presenting && medium))) return false
    if (
      frame === 'feasibility' &&
      (r.setting || reader || !/^(?:call|meeting|chat|discussion|conversation|demo|walkthrough|intro|sync)$/.test(noun))
    )
      return false
    // A scheduled data sync can have a date too. Require human contact.
    if (noun === 'sync' && (article !== 'a' || (!writer && !reader && !medium))) return false
    if (action === 'set up' && r.setting) return false
  }
  if (quantity) {
    // A calendar instruction or duration cannot turn an ordinary task into a meeting.
    if (calendar && (calendar === 'your' || tail)) return false
    if (
      frame === 'inclusive' &&
      timed &&
      quantity.duration &&
      /^(?:book|grab|schedule)$/.test(action) &&
      !tail &&
      !writer &&
      !reader
    )
      return true
    if (frame === 'offer') return action === 'book' && quantity.owner === 'your' && !tail
    return (writer || !!calendar) && !reader
  }

  // A written guide can introduce a person or explain content without
  // proposing any live contact.
  if (presenting && (frame !== 'offer' || (!timed && !medium && !event))) return false
  if (action === 'meet' && frame === 'command' && !timed && !medium && !tail) return false
  if (/^(talk|chat|speak|connect|meet)$/.test(action) && /^(?:about|regarding) /.test(tail) && !timed && !medium)
    return false

  if (frame === 'offer') return reader
  if (frame === 'inclusive') return true
  if (reader) return false
  return writer || frame === 'preference' || frame === 'availability' || frame === 'feasibility'
}

export function meetingAsk(sentence: string): string | undefined {
  const text = unquote(sentence).replace(/[.?!]+$/, '')
  const request = parse(
    text
      .replace(/ \[N-\d{2}\]$/, '')
      .replaceAll('’', "'")
      .toLowerCase(),
  )
  if (request && isInvitation(request)) return text
}
