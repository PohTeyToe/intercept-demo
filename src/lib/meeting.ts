import { unquote } from './sentences.ts'
import { COUNTRIES } from './countries.ts'

// Each match consumes a complete phrase from the left. Only the final
// topic may end the parse early, and it must match through the last word.
const either = (...parts: string[]) => '(?:' + parts.join('|') + ')'
const start = (...parts: string[]) => new RegExp('^' + either(...parts) + '(?= |$)', 'iu')

const role =
  /(?:(?:technical|product|sales|solutions|security|support|engineering|reference) )?(?:team|people|colleagues?|specialist|lead|engineer|consultant|customer|manager|advisor|representative)/
    .source
const writer = either('me|us|northwind(?: experts)?', "(?:our|my|northwind[’']s) " + role)
const other = either('you|(?:your|the) ' + role, /(?:dr|professor|ms|mrs|mr|mx)\.? \p{L}+(?:-\p{L}+)?/u.source)
const unspecified = 'an? (?:engineer|specialist)'
const person = either(writer, other, unspecified)
const fromWriter = start(writer)
const partner = start('(?:with|for) ' + person)
const subject = start(
  'how about we',
  'care to',
  'our team would love to',
  /let(?:['’]s| us)|why don['’]t we|(?:i|we)(?: would| could| can| will|['’]d|['’]ll)(?: (?:love|like|be happy) to)?/
    .source,
  /(?:i['’]m )?happy to|(?:do you )?want to|would you like to|would you mind|is it possible to/.source,
  /when are you free to|(?:are|would) you (?:be )?(?:free|available|willing) to|please|have you got/.source,
  /(?:when )?(?:can|could|shall|may|would|will|should|might|do) (?:we|i|our (?:team|engineer)|you|your team)/.source,
)

const number = /(?:a few|five|ten|fifteen|twenty|thirty|sixty|\d{1,3})/.source
const duration = either(number + ' (?:short )?minutes?', 'half an hour', 'an hour', 'a quarter of an hour')
const adjective = either(
  'short|quick|free|brief|introductory|planning|live|informal|discovery|phone|video|technical|private|personal|product',
  'one-on-one|one-to-one|follow-up|small group|' + number + '-minute',
)
const description = '(?:' + adjective + ' ){0,2}'
const extraNoun = either('discussion', 'conversation', 'consultation', 'catch-up', 'sync', 'intro', 'introduction')
const event = either(
  '(?:an? |the |our |your )?' +
    description +
    '(?:meeting|call|chat|demo|demonstration|walkthrough|coffee|chance to meet)',
  'an? ' + description + extraNoun,
  'your complimentary consultation',
)
const calendar = 'on (?:my|our|your|the) calendar'
const slot = either(
  duration + '(?: of (?:your|my|our) time)?',
  '(?:some |a short |a little )?time (?:together|' + calendar + ')',
  'a (?:short )?(?:(?:calendar|meeting|time) )?slot|a spot ' + calendar,
  'a time(?! to )',
)
const contact = '(?:meet|talk|speak|chat|connect|sync|catch up|get together)'
const booking =
  '(?:book|schedule|set up|arrange|reserve|join|attend|have|spare|take|grab|offer|host|make room for|set aside)'
// Time requests require a booking with the sender even in a question.
const choose = '(?:pick|select|choose) a (?:meeting |time )?slot'
const eventAction = start(
  '(?:send|share|suggest|reply with) (?:me |us )?(?:your availability|a time|a date|(?:two|three|several|a few|[2-9]) (?:dates|times|slots))' +
    '(?: that work)? for ' +
    either(event, 'us to ' + contact),
  choose + ' for ' + event,
  'pencil (?:me|us|you) in for ' + event + '|pencil in ' + event,
  'let me know when you can spare time for us to ' + contact,
  '(?:hop|jump) on (?:a |the )?(?:quick |video )?call',
  '(?:have )?a moment for ' + event,
  'put ' + event + ' ' + calendar,
  'see a (?:live |product )?demo',
  booking + ' ' + event,
)
const timeAction = start(
  '(?:send|share) (?:me |us )?your availability',
  choose + '(?: in (?:my|our) diary| ' + calendar + ')?',
  'pencil (?:me|us|you) in',
  'put (?:some time|' + slot + ') ' + calendar,
  'grab ' + duration + ' on my calendar',
  booking + ' ' + slot,
)
const timeToContact = start('(?:' + booking + '|find) (?:a |some |a little )?(?:time|date) to (' + contact + ')')
const writerBooking = /^pencil (?:me|us) in$| (?:on (?:my|our) calendar|in (?:my|our) diary)$/i
const personal = start(
  '(?:meet|call|(?:talk|speak|chat) to) (' + person + ')(?: back)?',
  '(?:join|joining) (' + person + ') for ' + event,
)
const verb = start(contact, 'call')
const country = 'in (?:' + Object.keys(COUNTRIES).join('|') + ')'
const proposal = start(
  /(?:are|would) you (?:be )?(?:free for|available for|open to|interested in)|would you like(?! to )|would you be up for/
    .source,
)
const invite = start(event, 'a personal tour of the dashboard')
const writerSide = either('me', 'us', 'our ' + role)
const bookingPurpose = either('for ' + event, 'to arrange ' + either(event, 'your walkthrough'))
// Verbs such as email or reply need an explicit booking. Neither an
// arbitrary recipient nor the rest of a sentence can fill this slot.
const message = start(
  '(?:contact|reach out to) ' + writerSide + '(?: ' + bookingPurpose + ')?',
  'email ' + writerSide + ' to arrange ' + event,
  'drop me a line',
  'give our office a ring',
)
const contactRequest = start('get in touch', 'reply to book ' + event)
const calendarBooking = start('find time on my calendar', 'grab time on my calendar')
const presentation = either(
  'walk you through it',
  'walk you through the checklist',
  'show you a demo',
  'show you a quick demo',
  'show you the product',
  'show you the dashboard',
)
// These first-person offers supply the speaker only for the actions listed.
const offerLead = start(
  either("i['’]d be glad to", 'i would be glad to', 'glad to', 'happy to', 'let me') +
    '(?= ' +
    either('meet', 'hop on a call', presentation) +
    '(?: |$))',
)
const writerCall = start('phone ' + writerSide)
const directOffer = start(presentation, 'phone you', 'give you a ring', 'give you a call')
const jointEvent = start('get together', 'host a small group session')
const workshop = start('run a workshop', 'schedule a workshop')
const teamDiscussion = start('discuss these findings', 'discuss the rollout')
const sharedReview = start(
  'talk through (?:your|the) draft',
  'go through (?:the costs|the plan) together',
  'compare notes',
)
const preface = start('if you are interested,', 'to review your options,')
const invitedAction = start('can we', 'could we', 'book ' + event + ' with ' + writerSide)
const city = start('in London')
const definition = start('of the approval process', 'of the dashboard')
const timeOnly = start(slot)

// Only known times, in-person settings and media can modify the act.
// A recurrence is not a single appointment.
const weekday = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)'
const month = '(?:january|february|march|april|may|june|july|august|september|october|november|december)'
const day = /\d{1,2}(?:st|nd|rd|th)?/.source
const date = either(month + ' ' + day, day + ' (?:of )?' + month, /\d{4}-\d\d?-\d\d?|\d\d?\/\d\d?(?:\/\d{2,4})?/.source)
const time = either(
  '(?:today|tomorrow|in the|(?:(?:on|next|this) )?' + weekday + ') (?:morning|afternoon|evening)',
  'now|today|tomorrow|tonight|later|soon|at your convenience',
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
// Consume the event separately. Neither a duration nor a date alone
// turns a question about availability into a contact request.
const availability = start(
  'got time for',
  'are you free ' + time + '(?: ' + time + ')? for',
  '(?:do you have|can you spare) ' + duration + '(?: ' + time + ')? for(?= ' + event + '(?: |$))',
)
const appointmentTime = start('(?:for )?' + time)
const occasion = /^(?:for )?(?:before|after|during|over|once|when) /i
const medium = start(
  /(?:over|via|by|on) (?:zoom|teams|google meet|phone|video|the phone|a (?:video )?call)|in person|together/.source,
  'over coffee',
)
const coffee = start('for coffee')
const telephone = start(/on \+\d(?:[ -]?\d){7,14}/.source)
const venue = start(
  country,
  'at (?:your|our) office|at the (?:event|conference|workshop)|by the (?:registration|front) desk',
)
const dateOffer = start('(?:would|could|does) ' + time + '(?: ' + time + ')? (?:work|suit you) for')
const question = start('is', 'would', 'could')
const ending = start('possible|work(?: for you)?|suit you|be helpful|be possible')

// Openers are not evidence by themselves. Even the last noun phrase
// has a finite vocabulary, so an object, second clause or recurrence
// cannot hide behind an otherwise valid invitation.
const topic = either(
  'pricing|costs?|budget|timing|scope|access|training|options|risk|next steps|requirements|needs|questions|goals',
  'pilot|rollout|proposal|draft|project|review|plan|roadmap|strategy|timeline|product|results|findings|manuscript|timetable',
)
const phrase = '(?:(?:the|your|our|this) )?(?:ai |project |training |bus |product )?' + topic
const joinByVideo = start('get on zoom and discuss ' + phrase)
const purpose = new RegExp(
  '^(?:to (?:discuss|talk about|talk through|go over|review|walk through|show you)|about|regarding|on) ' +
    '(?:changes to )?' +
    phrase +
    '(?: and ' +
    phrase +
    ')?$',
  'i',
)

// These are complete endings, never arbitrary text after a preposition.
const endings = new Set([
  'to discuss',
  'to discuss this',
  'to discuss it',
  'to discuss next steps',
  'to go over this',
  'to go over it',
  'to talk it through',
  'to talk through this',
  'to talk through it',
  'to walk you through it',
  'to connect',
  'to catch up',
  'about this',
  'about next steps',
])

// Only grammatical roles count. A pronoun in a topic, venue or time cannot
// add a participant. A contact noun never supplies either side by itself.
const inclusive = /^(?:when )?(?:can we|could we|shall we|should we|let['’]s|let us|how about we)$/i
const addressed = start(
  '(?:when )?are you free',
  'are you available',
  'do you have ' + duration,
  'would you be open to',
  'would you like',
  'want to',
  'care to',
  'got time for',
)
const speaker = /\b(?:i|we|our team|our engineer|let me|happy to|glad to)\b/i
const reader = /^(?:you|your (?:\w+ )?team)$/i
const meetingByNature = /\b(?:call|meeting|chat|discussion|conversation|demo|walkthrough|intro|sync)$/i

type Parties = {
  frame: string
  event: string
  feasibility: boolean
  setting: boolean
  timeOnly: boolean
  writer: boolean
  reader: boolean
  thirdParty: boolean
}

function bothSides(p: Parties) {
  if (p.feasibility) {
    return !p.setting && !p.thirdParty && !p.reader && meetingByNature.test(p.event)
  }
  // Offering refreshments or setting up equipment does not identify
  // participants, even if "we" could perform the task together.
  if (/^(?:offer|host|arrange|book|set up|take|reserve) .*coffee$/i.test(p.event)) return false
  if (/^would you like$/i.test(p.frame) && /coffee$/i.test(p.event) && !p.writer) return false
  if (/^set up .*demo$/i.test(p.event) && p.setting) return false
  if (/^(?:host|attend|offer) /i.test(p.event) && !p.writer && !p.reader) return false
  const command = !p.frame || /^please$/i.test(p.frame)
  const asksReader = /\byou\b/i.test(p.frame) || addressed.test(p.frame)
  const together = inclusive.test(p.frame)
  // Scheduling a slot is not an act of contact without a named recipient.
  if (p.timeOnly) return p.writer && !p.thirdParty && (command || asksReader || together)
  if (together) return true
  if (addressed.test(p.frame) && !p.thirdParty && !p.reader) return true
  if (command || asksReader) return p.writer && !p.thirdParty
  // "I'll" and "we'll" only supply the writer. The reader must be an
  // actual object of the act, never inferred from a statement of intent.
  return speaker.test(p.frame) && p.reader
}

export function meetingAsk(sentence: string): string | undefined {
  const raw = unquote(sentence)
  const text = raw.replace(/[.?!]+$/, '')
  let rest = text.replace(/ \[N-\d{2}\]$/, '')
  function take(pattern: RegExp) {
    const hit = pattern.exec(rest)
    if (hit) rest = rest.slice(hit[0].length).trimStart()
    return hit
  }

  if (take(preface) && !invitedAction.test(rest)) return
  const available = take(availability)
  const proposalFrame = available ?? take(proposal)
  const dateFrame = !proposalFrame && take(dateOffer)
  const subjectFrame = !proposalFrame && !dateFrame && (take(offerLead) ?? take(subject))
  const predicate = !proposalFrame && !dateFrame && !subjectFrame && take(question)
  const nominal = proposalFrame || predicate || dateFrame
  const opening = proposalFrame || dateFrame || subjectFrame || predicate
  const parties: Parties = {
    frame: opening ? opening[0] : '',
    event: '',
    feasibility: !!(predicate || dateFrame),
    setting: !!dateFrame && occasion.test(dateFrame[0].split(' ').slice(1).join(' ')),
    timeOnly: false,
    writer: false,
    reader: false,
    thirdParty: false,
  }
  function participant(who: string) {
    if (fromWriter.test(who)) parties.writer = true
    else if (reader.test(who)) parties.reader = true
    else parties.thirdParty = true
  }

  let bare = ''
  let live = false
  let scheduled = false
  let needsLive = false
  let needsPerson = false
  let onlyDates = false
  const eventMatch = take(nominal ? invite : eventAction)
  if (eventMatch) {
    const act = eventMatch[0]
    parties.event = act
    // The recipient of an availability email isn't necessarily attending.
    if (/\bfor us to\b|^pencil (?:me|us) in\b|\bon (?:my|our) calendar$/i.test(act)) parties.writer = true
    if (/\byour (?!availability\b|calendar\b)/i.test(act)) parties.thirdParty = true
    if ((proposalFrame || predicate) && /\bdemo$/i.test(act)) take(definition)
  } else if (nominal) {
    if (available || parties.feasibility) return
    const slotMatch = take(timeOnly)
    if (!slotMatch) return
    parties.timeOnly = true
    parties.writer = writerBooking.test(slotMatch[0])
  } else if (take(calendarBooking)) {
    parties.writer = true
    parties.timeOnly = true
    onlyDates = true
  } else if (take(message) || take(writerCall)) {
    parties.writer = true
  } else if (take(directOffer)) {
    parties.reader = true
  } else if (take(workshop) || take(teamDiscussion)) {
    needsPerson = true
  } else if (take(sharedReview)) {
    needsLive = true
  } else if (take(joinByVideo)) {
    live = true
  } else if (take(jointEvent) || take(contactRequest)) {
    // A joint action still has to pass the same participant test.
  } else {
    const bookingMatch = take(timeAction)
    if (bookingMatch) {
      parties.timeOnly = true
      parties.writer = writerBooking.test(bookingMatch[0])
    } else {
      const direct = take(personal)
      if (direct) participant(direct[1] ?? direct[2])
      else {
        const act = take(timeToContact)?.[1] ?? take(verb)?.[0]
        if (!act) return
        bare = act.toLowerCase()
      }
    }
  }

  let needsEnding = !!predicate
  while (rest) {
    const when = take(appointmentTime)
    if (when) {
      scheduled = true
      if (occasion.test(when[0])) parties.setting = true
      continue
    }
    if (onlyDates) return
    if (needsEnding && take(ending)) {
      needsEnding = false
      continue
    }
    if (bare === 'meet' && take(coffee)) {
      bare = ''
      continue
    }
    const who = take(partner)
    if (who) {
      participant(who[0].replace(/^(?:with|for) /i, ''))
      continue
    }
    const channel = take(medium)
    if (channel) {
      if (channel[0].toLowerCase() !== 'together') live = true
      if (/^(?:over coffee|in person)$/i.test(channel[0])) parties.setting = true
      continue
    }
    if (take(telephone)) continue
    if ((parties.writer && take(city)) || (!['call', 'connect', 'sync'].includes(bare) && take(venue))) {
      parties.setting = true
      continue
    }
    if (bare && /^on /i.test(rest)) return
    if (!purpose.test(rest) && !endings.has(rest.toLowerCase())) return
    // A topic alone can be a transition in a guide, even with "let's".
    if (
      /^let(?:['’]s| us)$/i.test(parties.frame) &&
      ['talk', 'chat', 'speak'].includes(bare) &&
      !scheduled &&
      !live &&
      !parties.writer &&
      !parties.reader
    )
      return
    rest = ''
  }
  if (needsEnding || (needsLive && !live)) return
  const person = parties.writer || parties.reader
  if (needsPerson && !person && !parties.thirdParty) return
  // A sync can be a background job and an intro can be written material.
  if (/\b(?:sync|catch-up|intro)$/i.test(parties.event) && !person && !live) return
  if (bothSides(parties)) return text
}
