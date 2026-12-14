// Match a contact term and a compatible request or offer in one sentence.
// In particular, "request volume" and "must meet a target" aren't invitations.
const contact = /\b(?:meet(?! (?:the|a|our|your|these|those|its) (?:goals?|needs?|deadlines?|targets?|requirements?|standards?|criteria)\b)|meetings?|calls?|chats?|talks?|conversations?|discussions?|demos?|consultations?|time(?! (?:limit|zone|series|it takes))|minutes?|calendar|(?:get|getting) together|connect|sessions?|walkthroughs?|appointments?|catch up|speak|discuss|sync|reach out|get in touch)\b/i
const frames = [
  /\b(?:can|could|shall|should|would|will|may|might|do|did|are) (?:we|i|you)\b/i,
  /\b(?:let(?:['’]?s| us)|please|how about|what about)\b/i,
  /\b(?:i|we)(?:['’]d| would| can| could| will|['’]ll) (?:love|like|be happy|be glad|offer|arrange|set up|schedule|book|give)\b/i,
  /\b(?:happy to|open to|available (?:to|for)|free (?:to|for))\b/i,
  /\b(?:the |our )?next step\b.{0,48}?\b(?:is|would be|could be)\b/i,
  /^(?:book|schedule|set up|arrange|request|reserve|attend|join|grab|hop on|jump on|make time for|set aside)\b/i,
]
const enclosed = [
  [/\b(?:is|would|could)\b/i, /\b(?:possible|work|suit|help|feasible|available|convenient|useful)\b/i],
  [/\bput\b/i, /\bon\b/i],
]
const imperative = /^(?:meet|talk|chat|connect|speak|call|e-?mail|phone|message|contact|ping|reply to|write to|text|reach out|get in touch)\b(?: (?:to|with))? (?:us|me|our|the team|northwind)\b/i
const suggestion = /\b(?:would|could|should) be (?:our |the )?next step\b/i

export function meetingAsk(sentence: string): string | undefined {
  const text = sentence.replace(/[.?!]+$/, '')
  if (imperative.test(text)) return text
  const word = text.match(contact)
  if (!word) return
  for (const pattern of frames) {
    const frame = text.match(pattern)
    if (frame && contact.test(text.slice(frame.index! + frame[0].length))) return text
  }
  if (suggestion.test(text.slice(word.index!))) return text
  for (const [open, close] of enclosed) {
    const start = text.match(open)
    if (!start) continue
    const rest = text.slice(start.index! + start[0].length)
    const end = rest.match(close)
    if (end && contact.test(rest.slice(0, end.index))) return text
  }
}
