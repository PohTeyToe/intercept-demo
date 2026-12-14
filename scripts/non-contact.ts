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
  for (const input of advice) {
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
    advice.length +
      ' non-contact requests, ' +
      distinct.size +
      ' distinct ownership probes (' +
      total +
      ' case applications)',
  )
}
