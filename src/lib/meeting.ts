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
// Only a calendar or clock reference can disambiguate a document from
// an appointment. Relative words like "later" can describe the next page.
const time = either(
  'later (?:today|this (?:week|month))',
  '(?:tomorrow|(?:(?:on|next|this) )?' + weekday + ')(?: (?:morning|afternoon|evening))?',
  '(?:this|next) (?:week|month)',
  '(?:on )?' + date + '(?:,? [0-9]{4})?',
  /(?:at )?\d{1,2}(?::\d\d)? ?[ap]m|at (?:noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}(?::\d\d)?)/
    .source,
  /in (?:a|one|two|three|four|five|six|seven|eight|nine|ten|a few|\d+) (?:days?|weeks?)/.source,
)
const vague = start('(?:this|next|today|in the) (?:morning|afternoon|evening)', 'now|today|tonight|later|soon|shortly')
const convenience = start('whenever (?:suits|works for) you')
const freeMoment = start('when you have (?:a minute|a moment|time)')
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
const participant = start('(with|for) (you and your team|' + person + ')')
const adjective = either(
  'short|quick|brief|introductory|planning|live|informal|discovery|phone|video|technical|private|product|free|one-on-one|one-to-one|follow-up',
  number + '-minute',
)
const noun =
  '(?:meeting|call|chat|demo|demonstration|walkthrough|discussion|conversation|consultation|catch-up|sync|intro)'
const event = start(
  '(an?|another|some|the|our|your) (?:' + adjective + ' ){0,2}(?:(?:intro|walkthrough|discussion) (?=call|chat|meeting))?(' + noun + ')',
)
const eventVerb = start('book|schedule|set up|arrange|reserve|have|grab|take|join|hop on|jump on|pencil in')
const timeVerb = start('book|schedule|arrange|reserve|have|take|spare|grab|set aside|find|put|pick|select|choose')
const quantity = start(duration, '(?:some |a )?time', 'a (?:meeting |time )?slot')
const verb = start('meet|talk|speak|chat|connect|sync up|catch up|get together|call|get in touch')
const direct = start('(meet|call|contact|talk to|speak to|chat to|reach out to|join) (' + person + ')')
const through = start('through')
const presentation = start('(show|walk|give|invite) (' + person + ')')
const to = start('to')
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
  '(?:(?:do|would) you have|got|(?:can|could) you spare) (?:time|' +
    duration +
    ')(?: (' +
    when +
    '))? for(?= (?:an?|another|some|the|your|our) )',
  'would you be (?:open to|interested in)|would you like(?! to )',
  '(?<interest>are you (?:open to|interested in))',
)
const dateQuestion = start('(?:would|could|does) (' + when + ') (?:work|suit you) for')
const possible = start('is|would|could')
const ending = start('possible|work(?: for you)?|suit you|be helpful|be possible')
const inclusive = start("(?:when )?(?:can we|could we|shall we|should we|let's|let us|how about we)")
const preference = start(
  '(?:do you )?want to|would you like to|care to|(?:when )?are you (?:available|free) to',
  "let (?:me|us) know if you(?:'d| would) like to",
)
const modal = '(?:can|could|shall|may|would|will|should|might)'
const question = start(modal + ' (?:you|your team)')
const offer = start(
  modal + ' (?:i|we|our team)',
  "(?:i|we|our team)(?: would| could| can| will|'d|'ll)(?: (?:love|like|be happy|be glad) to)?",
  "(?:i'm )?(?:happy|glad) to|let me",
)
const polite = start('please|feel free to')

type Frame = 'inclusive' | 'preference' | 'availability' | 'feasibility' | 'offer' | 'question' | 'command'
type Request = {
  frame: Frame
  action: string
  object?: string
  partner?: string
  preposition?: string
  event?: { article: string; noun: string }
  quantity: boolean
  convenience: boolean
  timed: boolean
  medium: string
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
  else if (take(preference)) frame = 'preference' // 'let us know if ...' precedes 'let us'
  else if (take(inclusive)) frame = 'inclusive'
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
    medium: '',
    quantity: false,
    convenience: false,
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
      if (r.action === 'give' || r.action === 'invite') {
        if (r.action === 'invite' && !take(to)) return
        r.event = readEvent()
        if (!r.event) return
      } else if (r.action === 'walk' || r.action === 'show') {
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
        const booking = take(eventVerb) ?? take(timeVerb)
        if (!booking) return
        r.action = booking[0]
        if (eventVerb.test(r.action)) r.event = readEvent()
        if (!r.event) {
          if (!timeVerb.test(r.action) || !take(quantity)) return
          r.quantity = true
          if (take(bridge)) {
            r.event = readEvent()
            if (!r.event) return
          }
        }
      }
    }
  }

  const directRequest = r.object && (frame === 'command' || frame === 'question')
  let hasVagueTime = false
  while (rest) {
    if (!r.timed && take(appointment)) r.timed = true
    else if (!hasVagueTime && (take(vague) || (directRequest && take(freeMoment)))) hasVagueTime = true
    else if (!r.convenience && take(convenience)) r.convenience = true
    else if (!r.setting && take(setting)) r.setting = true
    else if (needsEnding && take(ending)) needsEnding = false
    else {
      const channel = !r.medium && (take(medium) || (r.action === 'meet' && take(coffee)))
      if (channel) {
        r.medium = channel[0]
        continue
      }
      if (r.tail) return
      const guest = !r.partner && take(participant)
      if (guest) {
        r.preposition = guest[1]
        r.partner = guest[2]
      } else {
        const clause = take(purpose)
        if (!clause) return
        r.tail = clause[0]
      }
    }
  }
  // A question about present interest needs an actual date or time.
  if (needsEnding || (available?.groups?.interest && !r.timed)) return
  return r
}

// A demo can be part of the guide. Accept only complete, adjacent
// directions to recorded material, never a loose mention of a video.
const playback = /^(?:watch|view|play|see) (?:it|the (?:video|recording|clip)) (?:here|above|below)[.!]?$/i
const pageReference = /^(?:it|the demo|the demonstration) is on page (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[.!]?$/i

// The only decision about participants and whether this is an invitation.
function isInvitation(r: Request, following: string) {
  const { frame, action, event, tail, timed, medium, partner } = r
  const companion = r.preposition === 'with' ? partner : undefined
  const withUs = companion === 'me' || companion === 'us'
  let writer = false
  let reader = false
  for (const object of [r.object, partner]) {
    if (!object) continue
    // In "should we call our manager?" the manager is a third party.
    // "Meet with" can name a vendor team as a participant, including
    // a department. An individual role in an inclusive frame stays out.
    const teamMeeting = action === 'meet' && object === companion && object.endsWith(' team')
    if (frame === 'inclusive' && object.startsWith('our ') && object !== 'our team' && !teamMeeting) return false
    if (/^(?:me|us|northwind|(?:my|our) .+)$/.test(object)) writer = true
    else if (object === 'you' || object === 'your team' || object === 'you and your team') reader = true
    else return false
  }

  if (event) {
    const { article, noun } = event
    const datedQuestion = article === 'the' && timed && (frame === 'availability' || frame === 'preference')
    if (!datedQuestion && !/^(?:a|an|another|some)$/.test(article)) return false
    const demo = noun === 'demo' || noun === 'demonstration'
    if (
      demo && frame === 'availability' && !timed && !medium && !partner && !tail &&
      (playback.test(following) || pageReference.test(following))
    ) return false
    const onCall = medium.endsWith(' call')
    if (/^(intro|walkthrough|discussion)$/.test(noun) && !timed && !withUs && !onCall) return false
    if (
      demo &&
      /^(set up|schedule|book|arrange)$/.test(action) &&
      !timed &&
      !withUs &&
      companion !== 'our team' &&
      !tail
    ) return false
    if (
      frame === 'feasibility' &&
      (r.setting || reader || !/^(?:call|meeting|chat|discussion|conversation|demo|walkthrough|intro|sync)$/.test(noun))
    ) return false
    // A scheduled data sync can have a date too. Require human contact.
    if (noun === 'sync' && (article !== 'a' || (!writer && !reader && !medium))) return false
    if (action === 'set up' && r.setting) return false
  }

  if (r.quantity && !event && !withUs) return false
  if (action === 'connect' && !timed && !withUs) return false
  // A direct object can introduce the people in the next section.
  if (action === 'meet' && writer && !companion && !timed && !medium && !tail) return false
  if ((action === 'show' || action === 'walk') && (frame !== 'offer' || (!timed && !medium && !event))) return false
  if ((action === 'give' || action === 'invite') && (frame !== 'offer' || !reader)) return false
  if (/^(talk|chat|speak|connect|meet)$/.test(action) && /^(?:about|regarding) /.test(tail) && !timed && !medium)
    return false

  if (frame === 'offer') return reader || (r.convenience && !!event && !writer)
  if (frame === 'inclusive') return true
  if (reader) return false
  return writer || frame === 'preference' || frame === 'availability' || frame === 'feasibility'
}

export function meetingAsk(sentence: string, following = ''): string | undefined {
  const text = unquote(sentence).replace(/[.?!]+$/, '')
  const request = parse(
    text
      .replace(/ \[N-\d{2}\]$/, '')
      .replaceAll('’', "'")
      .toLowerCase(),
  )
  if (request && isInvitation(request, following)) return text
}
