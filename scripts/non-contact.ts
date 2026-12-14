import { ledger } from '../src/lib/ledger.ts'
import { HEADINGS } from '../src/lib/checks.ts'
import { fmtMoney } from '../src/lib/format.ts'
import { fallback } from '../src/lib/fallback.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'

type Expect = (label: string, ok: boolean) => void

// The object in each action is a work product or a constraint. Even in
// a request frame the speaker isn't asking the recipient to make contact.
const actions = [
  'measure time spent on data entry',
  'reduce the time needed for setup',
  'allow time for validation',
  'record average processing time',
  'review the time estimates',
  'measure call duration',
  'compare average call volume',
  'analyze a call log',
  'remove the call identifier',
  'check the call transcript',
  'document the meeting notes',
  'review last month’s meeting minutes',
  'index the meeting recordings',
  'compare meeting costs',
  'remove the meeting password',
  'use calendar data',
  'review a calendar export',
  'measure calendar drift',
  'label the calendar columns',
  'check calendar permissions',
  'meet the quality standard',
  'meet the data requirements',
  'meet the deadline',
  'meet the new targets',
  'meet demand during training',
  'connect the tables',
  'connect the data sources',
  'connect the server to the network',
  'connect the records by ID',
  'connect each entry to its source',
  'book travel',
  'book the equipment',
  'book the expense',
  'book a room',
  'book the shipment',
]
function gerund(action: string) {
  const [verb, ...rest] = action.split(' ')
  return [verb.replace(/e$/, '') + 'ing', ...rest].join(' ')
}
const frames = [
  (a: string) => 'Can we ' + a + '?',
  (a: string) => 'Could we ' + a + '?',
  (a: string) => 'Shall we ' + a + '?',
  (a: string) => 'Would you ' + a + '?',
  (a: string) => 'Let us ' + a + '.',
  (a: string) => "Let's " + a + '.',
  (a: string) => 'Please ' + a + '.',
  (a: string) => 'Is ' + gerund(a) + ' possible?',
  (a: string) => 'Put ' + gerund(a) + ' on the agenda.',
  (a: string) => 'The next step is to ' + a + '.',
]
export const advice = frames.flatMap((frame) => actions.map(frame))

// An event can modify a work product ("a call log"), or be the subject
// of a report. A meeting-related preposition cannot turn it into contact.
const records = [
  'meeting notes',
  'call volume',
  'chat history',
  'demo data',
  'video call transcripts',
  'coffee orders',
  'meeting minutes',
  'call duration',
  'walkthrough recordings',
  'calendar data',
]
const tasks = [
  'Schedule the data refresh',
  'Book the training room',
  'Set up the pipeline',
  'Arrange a call recording export',
  'Set up a chat channel',
  'Schedule a meeting room inspection',
  'Book a demo booth',
  'Grab a coffee filter',
  'Schedule a video call quality test',
  'Set up a walkthrough template',
]
const operations = [
  'meet the requirements',
  'meet its deadline',
  'meet demand',
  'connect to the server',
  'sync the meeting notes',
  'call the function',
  'have a call log ready',
  'schedule a data backup',
  'set up a meeting reminder',
  'book a training venue',
]
export const nonInvitations = [
  ...records.flatMap((noun) => [
    'The ' + noun + ' changed after the review.',
    'Could we check the ' + noun + ' on Friday?',
    'Do you have the ' + noun + ' with you?',
    'Please review the ' + noun + ' before the demo.',
    'Any interest in a report about ' + noun + '?',
  ]),
  ...tasks.flatMap((task) =>
    [
      'for Friday',
      'before the demo data arrives',
      'on Tuesday',
      'to prepare for the call',
      'so we can review the meeting notes',
    ].map((tail) => task + ' ' + tail + '.'),
  ),
  ...operations.flatMap((task) =>
    ['tomorrow', 'at ten', 'next month', 'before the meeting', 'so the demo works'].map(
      (tail) => 'Can we ' + task + ' ' + tail + '?',
    ),
  ),
]

// Exercise each actual sheet field, including rounded and unrounded
// numbers. The selected company reports or compares someone else's data.
function otherOwners(c: Case) {
  const s = c.sheet
  const values = [
    'is called ' + s.name,
    s.country && 'is based in ' + s.country,
    s.industry && 'operates in ' + s.industry,
    s.founded && 'was founded in ' + s.founded,
    s.employees && 'has ' + s.employees.value.toLocaleString('en-US') + ' employees',
    s.employees?.year && 'measured its workforce in ' + s.employees.year,
    s.revenue && 'reported revenue of ' + fmtMoney(s.revenue),
    s.revenue && 'had sales of ' + s.revenue.value + ' in ' + s.revenue.currency,
    s.revenue?.year && 'reported sales in ' + s.revenue.year,
  ].filter(Boolean)
  return values.flatMap((value) => [
    s.name + ' says Alder Ltd ' + value + '.',
    s.name + ' believes that River Group ' + value + '.',
    s.name + ', whose supplier Greentree ' + value + ', publishes a report.',
    s.name + ' notes its partner ' + value + '.',
    s.name + ' compared its results with a company that ' + value + '.',
  ])
}

export function nonContact(cases: Case[], expect: Expect) {
  const nestle = cases.find((c) => c.id === 'nestle')!
  const negatives = [...advice, ...nonInvitations]
  expect('distinct non-contact inputs', new Set(negatives).size === 500 && nonInvitations.length === 150)
  for (const input of negatives) {
    const draft = reference.replace(HEADINGS[2], input + '\n' + HEADINGS[2])
    const result = ledger(nestle, draft)
    const line = result.lines.find((line) => line.sentence === input)
    expect(input, !!line && line.unverified && !line.values.length && result.checks.every((x) => x.pass))
  }
  const distinct = new Set<string>()
  let total = 0
  for (const c of cases) {
    const base = fallback(c)
    for (const input of otherOwners(c)) {
      const result = ledger(c, base.replace(HEADINGS[2], input + '\n' + HEADINGS[2]))
      const line = result.lines.find((line) => line.sentence === input)
      expect(c.id + ' ' + input, !!line && line.unverified && !line.values.length && !line.flags.has('facts'))
      distinct.add(input)
      total++
    }
  }
  expect('coverage across frames and fields', new Set(advice).size >= 300 && distinct.size >= 300)
  console.log(
    negatives.length +
      ' non-contact sentences, ' +
      distinct.size +
      ' distinct ownership probes (' +
      total +
      ' case applications)',
  )
}
