import { COUNTRIES } from './countries.ts'

// An invitation needs a complete predicate. Event and time nouns can only
// fill specific object positions. An unconsumed word invalidates the parse.
const person =
  /(?:me|us|you|(?:our|your|the) (?:technical |sales |product |solutions )?(?:team|specialist|lead|engineer|consultant)|northwind(?: experts)?)/
    .source
const event =
  /(?:an? |the |our |your )?(?:(?:short|quick|free|brief|introductory|planning|live|informal|discovery|video|technical|private|personal|one-on-one|follow-up|small group) )?(?:meeting|call|chat|talk|conversation|discussion|demo|consultation|session|walkthrough|appointment|sync|catch-up|chance to (?:meet|get together))/
    .source
const slot =
  /(?:(?:a few|five|ten|fifteen|twenty|thirty|sixty|\d{1,3}) (?:short )?minutes|(?:some |a short |a little )?time together|a (?:short )?calendar slot)/
    .source
const contact = /(?:meet|talk|speak|chat|connect|sync|catch up|get together|get in touch)/.source
const when =
  /(?:today|tomorrow(?: morning| afternoon)?|later|(?:this|next) (?:morning|afternoon|week|month)|(?:(?:on|next) )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:before|after) (?:lunch|the (?:event|workshop|panel)|you read this|reading chapter \d+))/
    .source
const where = '(?:in (?:' + Object.keys(COUNTRIES).join('|') + '|person)|at (?:your|our) office)'
const purpose =
  /(?:to (?:discuss|talk|meet|connect|compare notes|catch up)|about)(?: (?:your |these |the |our )?(?:needs|project|review|options|findings|access|budget|costs|next steps|timing|pilot|plan))?/
    .source
const timeOrPlace = '(?: ' + where + ')?(?: ' + when + ')?'
const ending = timeOrPlace + '(?: ' + purpose + ')?(?: ' + when + ')?'
const companion = '(?: (?:with|for) ' + person + ')?'
const object = '(?:' + event + '|' + slot + ')' + companion + '(?: together)?'
const action = [
  contact + '(?: with ' + person + ')?',
  '(?:meet|call)(?: ' + person + ')?',
  '(?:talk|speak) to ' + person,
  '(?:message|email|contact|ping|phone|reach out to) ' + person,
  '(?:book|schedule|set up|arrange|reserve|join|attend|have|grab|hop on|jump on|make room for|set aside) ' + object,
  '(?:book|schedule|set up|reserve|find) (?:some )?time' + timeOrPlace + ' ' + purpose,
  'join ' + person + ' for ' + event,
  'put (?:some time|' + object + ') on (?:my|our|your) calendar',
].join('|')
const request =
  /(?:(?:can|could|shall|may|would|will|should|might|do) (?:we|i|you)|let(?:['’]s| us)|please|(?:i|we)(?: would| could| can| will|['’]d|['’]ll)(?: (?:love|like|be happy) to)?|(?:i['’]m )?happy to|(?:are|would) you (?:be )?(?:free|available|willing) to|would you like to|is it possible to)/
    .source
const proposal = /(?:(?:are|would) you (?:be )?(?:free for|available for|open to)|would you like|how about|what about)/
  .source
const patterns = [
  '(?:' + request + ' )?(?:' + action + ')' + ending,
  proposal + ' ' + object + ending,
  '(?:is|would|could) ' + object + timeOrPlace + ' (?:possible|work|suit you|be helpful|be possible)' + timeOrPlace,
  '(?:the |our )?next step' + timeOrPlace + ' is ' + object + ending,
  object + ' (?:would|could|should) be (?:our |the )?next step',
  'put ' + object + timeOrPlace + ' on the agenda',
].map((grammar) => new RegExp('^(?:' + grammar + ')$', 'iu'))

export function meetingAsk(sentence: string): string | undefined {
  const text = sentence.replace(/[.?!]+$/, '')
  // A trailing citation is checked separately by Claims.
  const words = text.replace(/ \[N-\d{2}\]$/, '')
  if (patterns.some((pattern) => pattern.test(words))) return text
}
