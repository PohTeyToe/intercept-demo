import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import type { Case, Run } from '../src/lib/types.ts'
import { HEADINGS } from '../src/lib/checks.ts'
import { ledger } from '../src/lib/ledger.ts'
import { BREAKS } from '../src/engine/breaks.ts'
import { meetingAsk } from '../src/lib/meeting.ts'

// Cross each request frame with every contact term. Adjectives and time
// phrases vary independently, including for verbs ("a quick chance to meet").
const contacts = [
  'meet',
  'meeting',
  'call',
  'chat',
  'talk',
  'conversation',
  'discussion',
  'demo',
  'consultation',
  'time',
  'minutes',
  'calendar',
  'get together',
]
// Keep all 520 inputs. Even a dated duration alone cannot establish contact.
const outside = ['meet', 'talk', 'get together', 'time', 'minutes', 'calendar']
const frames = [
  'Can we arrange %?',
  'Could we schedule %?',
  'Shall we have %?',
  'Would you have %?',
  'Let us make room for %.',
  "Let's have %.",
  'Please reserve %.',
  'Is % possible?',
  'Put % on the agenda.',
  'The next step is %.',
]
function contactPhrase(word: string, adjective: boolean) {
  const adj = adjective ? 'short ' : ''
  if (word === 'meet' || word === 'get together') return 'a ' + adj + 'chance to ' + word
  if (word === 'minutes') return 'a few ' + adj + word
  if (word === 'time') return adjective ? 'a short time together' : 'some time together'
  if (word === 'calendar') return 'a ' + adj + 'calendar slot'
  return 'a ' + adj + word
}
const trials = frames.flatMap((frame) =>
  contacts.flatMap((word) =>
    [true, false].flatMap((adj) =>
      ['', ' next Tuesday'].map((when) => ({
        ask: frame.replace('%', contactPhrase(word, adj) + when),
        // A discussion needs an appointment. Arranging a demo does too,
        // unless a person or purpose is also specified.
        hold:
          !outside.includes(word) &&
          (word !== 'discussion' || !!when) &&
          (frame === 'Is % possible?'
            ? ['meeting', 'call', 'chat', 'conversation', 'discussion', 'demo'].includes(word)
            : /^(Can we|Could we|Shall we|Let's) /.test(frame) &&
              (word !== 'demo' || !!when || frame.includes('have'))),
      })),
    ),
  ),
)

export const matrix = trials.map((t) => t.ask)

// Check that adding context preserves a contact request. The topic is
// deliberately unrelated to sales, pricing or the fixture's vocabulary.
const contactActions = [
  'Can we meet',
  'Could you talk',
  'Shall we speak',
  'Can we chat',
  'Let’s connect',
  'Can we sync',
  'Can we sync up',
  'Let us catch up',
  'Please get in touch',
  'Want to hop on a call',
  'Can we jump on a call',
  'Can I call you',
  'Could we book a meeting',
  'Can we schedule a demo',
  'Can we set up a video call',
  'Could we arrange a walkthrough',
  'Shall we grab coffee',
  'Would you have fifteen minutes',
  'Could you spare half an hour',
  'Can we book some time on my calendar',
]
const contexts = [
  'tomorrow to discuss pricing',
  'next Tuesday to talk about your AI plan',
  'next week with our team',
  'this afternoon over Zoom',
  'on Friday at ten',
  'when you have a moment',
  'by phone regarding the manuscript',
  'on 2027-01-12 at 9:30 am',
  'about changes to the bus timetable',
  'so we can finish the seating chart',
]
const contextualAsks = contactActions.flatMap((action) =>
  contexts.map((context) => ({
    ask: action + ' ' + context + '?',
    // A time or topic cannot supply a missing party. Unsupported
    // contexts are checked too, including the former one-off topics.
    hold:
      ![
        'Can we sync',
        'Shall we grab coffee',
        'Would you have fifteen minutes',
        'Could you spare half an hour',
        'Can we book some time on my calendar',
      ].includes(action) &&
      ![
        'when you have a moment',
        'by phone regarding the manuscript',
        'about changes to the bus timetable',
        'so we can finish the seating chart',
      ].includes(context) &&
      (!['Could you talk', 'Please get in touch'].includes(action) || context === 'next week with our team') &&
      (!['Let’s connect', 'Can we schedule a demo', 'Could we arrange a walkthrough'].includes(action) ||
        context !== 'this afternoon over Zoom'),
  })),
)

type Expect = (label: string, pass: boolean, info?: string) => void

export function mutations(cases: Case[], expect: Expect) {
  for (const { ask, hold } of contextualAsks) expect('contact in context: ' + ask, !!meetingAsk(ask) === hold)
  const controls = [
    'Check how much time the team has.',
    'A meeting summary can contain errors.',
    'Training does not replace clear ownership.',
    'This chapter covers calendar data.',
    'Set a realistic time limit for each review.',
    'The next step is to confirm access.',
    'Use the call logs only with permission.',
    'Before a demo, confirm who owns the data.',
  ]
  for (const advice of controls) expect('clean advice: ' + advice, !meetingAsk(advice))
  expect('distinct request matrix', new Set(matrix).size === 10 * 13 * 4)
  expect('typed meeting ask', !!meetingAsk('Can we meet to discuss?'))
  // Independently captured with the ledger at 552fb3b. Digest the source
  // text, label, slice and both endpoints in stable model/file/attempt order.
  const highlights: Record<string, unknown> = {}
  let edits = 0,
    marks = 0
  const missed = new Map<string, string[]>()
  let drafts = 0,
    wrapped = 0
  for (const model of ['opus', 'sonnet']) {
    const dir = 'data/runs/' + model + '/'
    for (const file of readdirSync(dir)
      .sort()
      .filter((f) => f.includes('.r'))) {
      const run: Run = JSON.parse(readFileSync(dir + file, 'utf8'))
      const c = cases.find((c) => c.id === run.caseId)!
      for (const { draft, n } of run.attempts) {
        drafts++
        const tag = model + ' ' + file + ' #' + n
        const base = ledger(c, draft)
        const inflated = BREAKS[1].apply(draft, c)
        expect(
          tag + ' inflated revenue',
          ledger(c, inflated).lines.some(
            (line) => line.sentence.startsWith(c.sheet.name + ' reported revenue of ') && line.flags.has('facts'),
          ),
        )
        const marked = base.lines.filter((line) => line.values.length)
        highlights[model + '/' + file + ':' + n] = marked.map((line) => ({
          s: line.sentence,
          v: line.values.map((v) => [v.field, line.sentence.slice(v.start, v.end), v.start, v.end]),
        }))
        for (const line of marked) {
          marks += line.values.length
          const altered = line.sentence.replace(/[.!?]$/, '') + ' according to Cedar Labs.'
          const edited = ledger(c, draft.replace(line.sentence, altered)).lines.find((l) => l.sentence === altered)
          expect(tag + ' extra words in ' + line.sentence, !!edited && edited.unverified && !edited.values.length)
          edits++
        }
        const grades = (checks: typeof base.checks) => checks.map((ch) => ch.id + '=' + ch.pass).join()
        const insert = (addition: string) => draft.replace(HEADINGS[2], addition + '\n' + HEADINGS[2])
        for (const line of base.lines.filter((l) => !l.unverified)) {
          const mid = line.sentence.indexOf(' ', Math.floor(line.sentence.length / 2))
          const wrappedClaim = line.sentence.slice(0, mid) + '\n' + line.sentence.slice(mid + 1)
          const edit = draft.replace(line.sentence, wrappedClaim)
          const after = ledger(c, edit)
          expect(
            tag + ' wrapped ' + line.sentence.slice(-7),
            mid > 0 &&
              edit !== draft &&
              grades(after.checks) === grades(base.checks) &&
              after.unverified === base.unverified &&
              after.lines.some((l) => l.sentence === line.sentence && !l.unverified),
          )
          wrapped++
        }
        const fact = base.lines.find((l) => l.values.some((v) => v.field === 'company'))!
        const alt = cases.find((other) => other.sheet.name !== c.sheet.name && other.sheet.country !== c.sheet.country)!
        const changed = fact.sentence.replace(c.sheet.name, alt.sheet.name)
        const swapped = ledger(c, draft.replace(fact.sentence, changed)).lines.find((l) => l.sentence === changed)
        expect(tag + ' other company', !!swapped && swapped.unverified && !swapped.values.length)
        const advice =
          'In ' + c.sheet.country + ', use data from ' + alt.sheet.country + ' only after confirming access.'
        const location = fact.values.find((v) => v.field === 'country')
        const withoutPlace = location
          ? fact.sentence.slice(0, location.start) + fact.sentence.slice(location.end)
          : fact.sentence
        const moved = ledger(c, insert(advice).replace(fact.sentence, withoutPlace))
        const target = moved.lines.find((l) => l.sentence === advice)!
        expect(
          tag + ' country in advice',
          target.unverified && !target.values.length && !target.flags.size && moved.unverified === base.unverified + 1,
        )
        const headcount = base.lines.find(
          (l) => l.values.some((v) => v.field === 'employees') && /\bemployees\b/.test(l.sentence),
        )
        if (headcount) {
          const customers = headcount.sentence.replace(/\bemployees\b/, 'customers')
          const after = ledger(c, draft.replace(headcount.sentence, customers))
          const line = after.lines.find((l) => l.sentence === customers)
          expect(
            tag + ' relabeled count',
            !!line &&
              line.unverified &&
              !line.flags.has('facts') &&
              !line.values.some((v) => v.field === 'employees' || v.field === 'employee year'),
          )
        }
        const value = c.sheet.employees?.value ?? alt.sheet.employees!.value
        const original = c.sheet.name + ' has ' + value.toLocaleString('en-US') + ' employees.'
        for (const field of ['employees', 'customers', 'revenue']) {
          const changed = original.replace('employees', field)
          const line = ledger(c, insert(changed)).lines.find((l) => l.sentence === changed)!
          expect(
            tag + ' field ' + field,
            line.unverified &&
              line.values.some((v) => v.field === 'employees') === (field === 'employees' && !!c.sheet.employees) &&
              line.flags.has('facts') === (field === 'revenue' || (field === 'employees' && !c.sheet.employees)),
          )
        }
        for (const { ask, hold } of trials) {
          const review = ledger(c, insert(ask))
          const result = review.checks.find((ch) => ch.id === 'meeting')!
          const added = review.lines.find((l) => l.sentence === ask)
          if (!added?.unverified || result.pass === hold || result.spans.length !== Number(hold)) {
            const failures = missed.get(ask) ?? []
            failures.push(tag)
            missed.set(ask, failures)
          }
        }
      }
    }
  }
  const digest = createHash('sha256').update(JSON.stringify(highlights)).digest('hex')
  expect(
    'all original value spans',
    marks === 849 && digest === '2ba85b46b6c836441c79b65277ae995445afd5301c3bd3fdbbf0550356e71c08',
    digest,
  )
  console.log(marks + ' original highlights, ' + edits + ' sentence edits')
  for (const ask of matrix) expect('contact ' + ask, !missed.has(ask), missed.get(ask)?.join(', '))
  expect('all saved attempts', drafts === 99 && wrapped > 0)
  console.log(
    drafts + ' recorded attempts, ' + wrapped + ' wrapped claims, ' + matrix.length + ' invitations per attempt',
  )
}
