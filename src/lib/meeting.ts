import { unquote } from './sentences.ts'
import { COUNTRIES } from './countries.ts'

// Each match consumes a complete phrase from the left. Only the final
// topic may end the parse early, and it must match through the last word.
const either = (...parts: string[]) => '(?:' + parts.join('|') + ')'
const start = (...parts: string[]) => new RegExp('^' + either(...parts) + '(?= |$)', 'iu')

const role =
  /(?:(?:technical|product|sales|solutions|security|support|engineering|reference) )?(?:team|people|colleagues?|specialist|lead|engineer|consultant|customer|manager|advisor|representative)/
    .source
const writer = either(
  'me|us|northwind(?: experts)?',
  "(?:our|my|northwind[’']s) " + role,
  'an? (?:engineer|specialist)',
)
const other = either('you|(?:your|the) ' + role, /(?:dr|professor|ms|mrs|mr|mx)\.? \p{L}+(?:-\p{L}+)?/u.source)
const person = either(writer, other)
const fromWriter = start(writer)
const partner = start('(?:with|for) ' + person)
const subject = start(
  /let(?:['’]s| us)|why don['’]t we|(?:i|we)(?: would| could| can| will|['’]d|['’]ll)(?: (?:love|like|be happy) to)?/
    .source,
  /(?:i['’]m )?happy to|(?:do you )?want to|would you like to|would you mind|is it possible to/.source,
  /(?:are|would) you (?:be )?(?:free|available|willing) to|please|have you got/.source,
  /(?:when )?(?:can|could|shall|may|would|will|should|might|do) (?:we|i|our (?:team|engineer)|you|your team)/.source,
  /(?:take a look at|check) (?:my|our) (?:calendar|diary) and/.source,
)
const sender = /\b(?:we|i|us|our|my)\b|let['’]s/i

const number = /(?:a few|five|ten|fifteen|twenty|thirty|sixty|\d{1,3})/.source
const duration = either(number + ' (?:short )?minutes?', 'half an hour', 'an hour', 'a quarter of an hour')
const adjective = either(
  'short|quick|free|brief|introductory|planning|live|informal|discovery|phone|video|technical|private|personal|product',
  'one-on-one|one-to-one|follow-up|small group|' + number + '-minute',
)
const event =
  '(?:an? |the |our |your )?(?:' +
  adjective +
  ' ){0,2}(?:meeting|call|chat|demo|demonstration|walkthrough|coffee|chance to meet)'
const calendar = 'on (?:my|our|your|the) calendar'
const slot = either(
  duration + '(?: of (?:your|my|our) time)?',
  '(?:some |a short |a little )?time (?:together|' + calendar + ')',
  'a (?:short )?(?:(?:calendar|meeting|time) )?slot|a spot ' + calendar,
)
const object = either(event, slot)
const contact = '(?:meet|talk|speak|chat|connect|sync|catch up)'
const booking =
  '(?:book|schedule|set up|arrange|reserve|join|attend|have|spare|take|grab|offer|host|make room for|set aside)'
const availability = either(
  '(?:send|share|suggest|reply with) (?:me |us )?(?:your availability|a time|a date|(?:two|three|several|a few|[2-9]) (?:dates|times|slots))' +
    '(?: that work)? for (?:' +
    event +
    '|us to ' +
    contact +
    ')',
  '(?:send|share) (?:me |us )?your availability',
  '(?:pick|select|choose) a (?:meeting |time )?slot(?: in (?:my|our) diary| ' + calendar + '| for ' + event + ')?',
  'pencil (?:me|us|you) in(?: for ' + event + ')?|pencil in ' + event,
  'let me know when you can spare time for us to ' + contact,
)
const action = start(
  availability,
  '(?:hop|jump) on (?:a |the )?(?:quick |video )?call',
  '(?:have )?a moment for ' + event,
  'put (?:some time|' + object + ') ' + calendar,
  booking + ' ' + object,
  '(?:' + booking + '|find) (?:a |some |a little )?(?:time|date) to ' + contact,
  '(?:reserve|schedule|book|set aside) (?:some )?time(?= to discuss )',
)
const personal = start(
  '(?:meet|call|(?:talk|speak|chat) to) (' + person + ')(?: back)?',
  '(?:join|joining) (' + person + ') for ' + event,
)
const verb = start(contact, 'call')
const country = 'in (?:' + Object.keys(COUNTRIES).join('|') + ')'
const proposal = start(
  /(?:are|would) you (?:be )?(?:free for|available for|open to|interested in)|would you like(?! to )|how about|what about/
    .source,
  /would you be up for|fancy|any interest in|interested in|time for|when (?:would be|is) a good time for/.source,
  '(?:the |our )?next step(?: ' + either(country, 'for (?:your|our) (?:team|department)') + ')? is',
)
const invite = start(object)

// Only known times, in-person settings and media can modify the act.
// A recurrence is not a single appointment.
const weekday = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)'
const month = '(?:january|february|march|april|may|june|july|august|september|october|november|december)'
const day = /\d{1,2}(?:st|nd|rd|th)?/.source
const date = either(month + ' ' + day, day + ' (?:of )?' + month, /\d{4}-\d\d?-\d\d?|\d\d?\/\d\d?(?:\/\d{2,4})?/.source)
const time = either(
  'now|today|tomorrow|tonight|later|soon|morning|afternoon|evening|at your convenience',
  '(?:this|next) (?:week|month|quarter|year|weekend|morning|afternoon|evening|' + weekday + ')',
  '(?:on )?(?:' + weekday + '|' + date + ')(?:,? [0-9]{4})?',
  /(?:at )?\d{1,2}(?::\d\d)? ?[ap]m|at (?:noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}(?::\d\d)?)/
    .source,
  '(?:in|for) ' + duration,
  /in (?:a|one|two|three|four|five|six|a few|\d+) (?:hours?|days?|weeks?|months?)/.source,
  '(?:before|after|during|over) (?:' +
    weekday +
    '|breakfast|lunch|dinner|launch|you read this|(?:the|your|our) (?:next )?(?:visit|appointment|holidays|event|trade show|workshop|conference|panel))',
  'when you (?:have a moment|finish reading|are free)|once the pilot ends',
)
const modifier = start(
  '(?:for )?' + time,
  /(?:over|via|by|on) (?:zoom|teams|google meet|phone|video|the phone|a (?:video )?call)|in person|together/.source,
  /on \+\d(?:[ -]?\d){7,14}/.source,
)
const venue = start(
  country,
  'at (?:your|our) office|at the (?:event|conference|workshop)|by the (?:registration|front) desk',
)
const offer = start('(?:would|could|does) ' + time + '(?: ' + time + ')? (?:work|suit you) for')
const question = start('(?:is|would|could)')
const ending = start('possible|work(?: for you)?|suit (?:you|your team)|be helpful|be possible')

// Openers are not evidence by themselves. Even the last noun phrase
// has a finite vocabulary, so an object, second clause or recurrence
// cannot hide behind an otherwise valid invitation.
const topic = either(
  'pricing|costs?|budget|timing|scope|access|training|options|risk|next steps|requirements|needs|questions|goals',
  'pilot|rollout|proposal|draft|project|review|plan|roadmap|strategy|timeline|product|results|findings|manuscript|timetable',
)
const phrase = '(?:(?:the|your|our|this) )?(?:ai |project |training |bus |product )?' + topic
const purpose = new RegExp(
  '^(?:to (?:discuss|talk about|talk through|go over|review|walk through|show you)|about|regarding|on) ' +
    '(?:changes to )?' +
    phrase +
    '(?: and ' +
    phrase +
    ')?$',
  'i',
)

export function meetingAsk(sentence: string): string | undefined {
  const raw = unquote(sentence)
  const text = raw.replace(/[.?!]+$/, '')
  let rest = text.replace(/ \[N-\d{2}\]$/, '')
  function take(pattern: RegExp) {
    const hit = pattern.exec(rest)
    if (hit) rest = rest.slice(hit[0].length).trimStart()
    return hit
  }

  // Track parties only in parsed positions. A "we" in an unrelated
  // clause or a "your" in the topic cannot decide who will attend.
  const proposed = take(proposal) ?? take(offer)
  const frame = !proposed && take(subject)
  const predicate = !proposed && !frame && take(question)
  const agenda = !proposed && !predicate && !frame && / on the agenda$/i.test(rest) && take(/^put /i)
  let writerPresent = !!frame && sender.test(frame[0])
  let anotherParty = !!frame && /\byour team$/i.test(frame[0])
  const participant = (who: string) => {
    if (fromWriter.test(who)) writerPresent = true
    else anotherParty = true
  }
  const nominal = proposed || predicate || agenda || (!frame && raw.endsWith('?') && /^an? /i.test(rest))
  let bare = ''
  if (nominal) {
    if (!take(invite)) return
  } else {
    const direct = take(personal)
    if (direct) participant(direct[1] ?? direct[2])
    else {
      const eventAction = take(action)
      if (eventAction) writerPresent ||= sender.test(eventAction[0])
      else {
        bare = take(verb)?.[0].toLowerCase() ?? ''
        if (!bare || (bare === 'call' && !frame)) return
      }
    }
  }

  let needsEnding = !!predicate || !!agenda
  while (rest) {
    if (needsEnding && take(agenda ? /^on the agenda$/i : ending)) {
      needsEnding = false
      continue
    }
    const who = take(partner)
    if (who) {
      participant(who[0].replace(/^(?:with|for) /i, ''))
      continue
    }
    if (take(modifier)) continue
    if (!['call', 'connect', 'sync'].includes(bare) && take(venue)) continue
    // A bare verb can govern “on” itself (meet on budget, call on
    // research). Only explicit participants or events license "on" as
    // a topic opener. Dates and media have already been consumed.
    if (bare && /^on /i.test(rest)) return
    if (!purpose.test(rest) && !(bare === 'meet' && rest.toLowerCase() === 'to discuss')) return
    rest = ''
  }
  if (!needsEnding && (writerPresent || !anotherParty)) return text
}
