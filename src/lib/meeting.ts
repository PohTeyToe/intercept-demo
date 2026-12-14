import { unquote } from './sentences.ts'
import { COUNTRIES } from './countries.ts'

// Parse a request from the left. A purpose may be open-ended, but only
// after a complete contact action. No search for keywords inside prose.
const either = (...parts: string[]) => '(?:' + parts.join('|') + ')'
const start = (phrase: string) => new RegExp('^' + phrase + '(?= |$)', 'iu')

const person = either(
  'me|us|you|northwind(?: experts)?',
  /(?:dr|professor|ms|mrs|mr|mx)\.? \p{L}+(?:-\p{L}+)?/u.source,
  /(?:an?|the|our|your|my) (?:(?:technical|product|sales|solutions|security|support|engineering|reference) )?(?:team|colleagues?|specialist|lead|engineer|consultant|customer|manager|advisor|representative)/
    .source,
)
const number = /(?:a few|five|ten|fifteen|twenty|thirty|sixty|\d{1,3})/.source
const duration = either(number + ' (?:short )?minutes?', 'half an hour', 'an hour', 'a quarter of an hour')
const modifier = either(
  'short|quick|free|brief|introductory|planning|live|informal|discovery|phone|video|technical|private|personal|complimentary',
  'one-on-one|one-to-one|follow-up|small group|' + number + '-minute',
)
const event =
  '(?:an? |the |our |your )?(?:' +
  modifier +
  ' ){0,2}' +
  either(
    'meeting|call|chat|talk|conversation|discussion|demo|demonstration|introduction|consultation|session|walkthrough|appointment|sync|catch-up|check-in',
    'coffee|chance to (?:meet|get together)',
  )
const calendar = 'on (?:my|our|your|the) calendar'
const slot = either(
  duration + '(?: of (?:your|my|our) time)?',
  '(?:some |a short |a little )?time together|a (?:short )?calendar slot',
  '(?:(?:some )?time|a slot|a spot) ' + calendar,
)
const object = either(event, slot)
const companion = '(?:with|for) ' + person
const medium = /(?:(?:over|via|by|on) (?:zoom|teams|google meet|phone|video|the phone|a (?:video )?call)|in person)/
  .source

// Modifiers are consumed one at a time so "next Tuesday at ten over Zoom"
// works in different orders without guessing how long the purpose is.
const weekday = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)'
const month = '(?:january|february|march|april|may|june|july|august|september|october|november|december)'
const day = /\d{1,2}(?:st|nd|rd|th)?/.source
const date = either(month + ' ' + day, day + ' (?:of )?' + month, /\d{4}-\d\d?-\d\d?|\d\d?\/\d\d?(?:\/\d{2,4})?/.source)
const time = either(
  'now|today|tomorrow|tonight|later|soon|then|morning|afternoon|evening|at your convenience',
  '(?:this|next) (?:week|month|quarter|year|weekend|morning|afternoon|evening|' + weekday + ')',
  '(?:on )?(?:' + weekday + '|' + date + ')(?:,? [0-9]{4})?',
  /(?:at )?(?:\d{1,2}(?::\d\d)? ?[ap]m)/.source,
  /at (?:noon|midnight|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}(?::\d\d)?)/.source,
  '(?:in|for) ' + duration,
  /in (?:a|one|two|three|four|five|six|a few|\d+) (?:hours?|days?|weeks?|months?)/.source,
  '(?:before|after|during|over) (?:' +
    weekday +
    '|breakfast|lunch|dinner|launch|you read this|reading chapter [0-9]+|(?:the|your|our) (?:next )?(?:visit|appointment|holidays|event|trade show|workshop|conference|panel))',
)
const location = either(
  'in (?:' + Object.keys(COUNTRIES).join('|') + ')',
  'at (?:your|our) office|at the (?:event|conference|workshop)|by the (?:registration|front) desk',
)
const telephone = /\+\d(?:[ -]?\d){7,14}/.source
const when = start(either('(?:for )?' + time, medium, 'with ' + person, 'together'))
const beneficiary = start('for ' + person)
const place = start(location)

// Only an established participant or event licenses an open-ended purpose.
// In particular "on" must be part of a date, medium or telephone number.
// It cannot turn a resource ("call on research") into a telephone call.
const purpose = /^(?:to|about|regarding|so|when|whenever|once) .+/i
const intent =
  /^to (?:discuss|talk|review|compare|explore|go over|plan|see|look at|walk through|cover|decide|clarify|share|answer|learn|hear|show|check|catch up)\b/i
// Bare topics accept a noun phrase, not an additional clause or a
// description of where to write something ("in the report").
const noun = /(?:[\p{L}’'-]+ ){0,2}[\p{L}’'-]+/u.source
const topic = new RegExp('^(?:about|regarding) ' + noun + '(?: (?:to|of|for|and) ' + noun + ')?$', 'iu')
const occasion = /^(?:when|whenever|once|so) (?:i|we|you) .+/i
const phoneNumber = new RegExp('^on ' + telephone + '$')

function complete(tail: string, verb = '') {
  let established = !verb
  while (tail) {
    const part = when.exec(tail) ?? (!verb && beneficiary.exec(tail))
    const modifier = part || (!/^(?:call|connect|sync)$/.test(verb) && place.exec(tail))
    if (modifier) {
      tail = tail.slice(modifier[0].length).trimStart()
      established = true
      continue
    }
    if (!verb) return purpose.test(tail) || phoneNumber.test(tail)
    if (established) return /^to /i.test(tail) ? intent.test(tail) : purpose.test(tail)
    if (verb === 'call') return occasion.test(tail)
    return topic.test(tail) || occasion.test(tail) || (verb !== 'sync' && verb !== 'connect' && intent.test(tail))
  }
  return true
}

const request = start(
  either(
    /(?:take a look at|check) (?:my|our) (?:calendar|diary) and/.source,
    /why don['’]t we|when (?:can|could|shall) we|would you mind|have you got/.source,
    /let(?:['’]s| us)|please|(?:do you )?want to|would you like to|is it possible to/.source,
    /(?:i|we)(?: would| could| can| will|['’]d|['’]ll)(?: (?:love|like|be happy) to)?|(?:i['’]m )?happy to/.source,
    /(?:are|would) you (?:be )?(?:free|available|willing) to/.source,
    /(?:can|could|shall|may|would|will|should|might|do) (?:we|i|you|your team|our engineer)/.source,
  ),
)
const proposal = start(
  either(
    /(?:are|would) you (?:be )?(?:free for|available for|open to|interested in)|would you like|how about|what about/
      .source,
    /would you be up for|fancy|any interest in|interested in|time for|when (?:would be|is) a good time for/.source,
  ),
)
const contact = '(?:meet|talk|speak|chat|connect|sync|catch up|get together|get in touch)'
const booking =
  '(?:book|schedule|set up|arrange|reserve|join|attend|have|spare|take|grab|offer|host|make room for|set aside)'
const bare = start(contact)
const availability = either(
  '(?:send|share|suggest|reply with) (?:me |us )?(?:your availability|a time|a date|(?:two|three|several|a few|[2-9]) (?:dates|times|slots))' +
    '(?: that work)? for (?:' +
    event +
    '|us to ' +
    contact +
    ')',
  '(?:pick|select|choose) a (?:meeting |time )?slot(?: in (?:my|our) diary| ' + calendar + '| for ' + event + '|(?=$))',
  'pencil (?:me|us|you) in(?: for ' + event + ')?',
  'pencil in ' + event,
)
const action = start(
  either(
    availability,
    'give ' + person + ' a (?:call|ring)',
    'meet ' + person,
    '(?:talk|speak) to ' + person,
    '(?:call|message|email|contact|ping|phone|reach out to) ' + person + '(?: back)?',
    'call ' + telephone + '(?: for ' + event + ')?',
    '(?:have )?a moment for ' + event,
    '(?:hop|jump) on (?:a |the )?(?:quick |video )?call',
    '(?:join|joining) ' + person + ' for ' + event,
    booking + ' ' + object,
    'put (?:some time|' + object + ') ' + calendar,
    // Bare "time" needs explicit contact, unlike a stated duration.
    '(?:' +
      booking +
      '|find) (?:a |some |a little )?(?:time|date)(?: ' +
      location +
      ')?' +
      either(
        ' ' + companion,
        '(?= to (?:' + contact + '|discuss|compare notes)(?: |$))',
        ' for (?:introductions|' + event + ')',
      ),
  ),
)
const invitation = start(either(object, 'getting together'))
const offerTime = new RegExp('^(?:would|could|does) (?:' + time + ')(?: ' + time + ')? work for (.+)$', 'i')
const predicate =
  /^(?:is|would|could) (.+?) (?:possible|work(?: for you)?|suit (?:you|your team)|be helpful|be possible)(?: (.+))?$/i
const nextStep = start(
  '(?:the |our )?next step(?: ' + either(location, 'for (?:your|our) (?:team|department)') + ')? is',
)
const recommendation = /^(.+?) (?:would|could|should) be (?:our |the )?next step$/i
const agenda = /^put (.+) on the agenda$/i

function invited(eventPhrase: string) {
  const match = invitation.exec(eventPhrase)
  return !!match && complete(eventPhrase.slice(match[0].length).trimStart())
}

export function meetingAsk(sentence: string): string | undefined {
  const raw = unquote(sentence)
  const text = raw.replace(/[.?!]+$/, '')
  const words = text.replace(/ \[N-\d{2}\]$/, '')
  const question = raw.endsWith('?')
  const offer = offerTime.exec(words)
  if (offer && invited(offer[1])) return text
  const prefix = proposal.exec(words) ?? nextStep.exec(words)
  if (prefix && invited(words.slice(prefix[0].length + 1))) return text
  if (question && /^an? /i.test(words) && invited(words)) return text
  const eventTest = predicate.exec(words) ?? recommendation.exec(words) ?? agenda.exec(words)
  if (eventTest && invited(eventTest[1]) && complete(eventTest[2] ?? '')) return text

  const frame = request.exec(words)
  const body = frame ? words.slice(frame[0].length + 1) : words
  const explicit = action.exec(body)
  if (explicit && complete(body.slice(explicit[0].length).trimStart())) return text
  const core = bare.exec(body) ?? (frame && /^call\b/i.exec(body))
  if (!core) return
  const tail = body.slice(core[0].length).trimStart()
  if (complete(tail, core[0].toLowerCase())) return text
}
