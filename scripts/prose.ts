import { HEADINGS } from '../src/lib/checks.ts'
import { ledger } from '../src/lib/ledger.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'
import { objects, reported } from './objects.ts'
import { reviewRequests } from './review-requests.ts'

// Each figure is attributed to the selected company. Exercise both orders
// of subject and amount, appositives, ownership, currencies and estimates.
export const wrongFigures = [
  "Nestlé's revenue was CHF 89.9 billion.",
  'Nestlé brings in about CHF 120 billion a year',
  'Nestlé, with revenue of 95 billion francs, needs a training plan.',
  'With revenue of 95 billion francs, Nestlé can fund the project.',
  'Nestlé has annual revenue of CHF 95 billion.',
  'Nestlé generates CHF 120 billion in annual revenue.',
  'Nestlé reported 95 billion Swiss francs in sales.',
  'Nestlé posted revenue of CHF 95 billion.',
  'Revenue at Nestlé was CHF 120 billion.',
  'Annual sales for Nestlé reached 120 billion francs.',
  'Nestlé’s annual turnover came to CHF 95 billion.',
  'Nestlé recorded sales of CHF 95 billion.',
  'Nestlé had CHF 95 billion in revenue.',
  'Nestlé brought in CHF 120 billion annually.',
  'Nestlé earns CHF 95 billion in revenue each year.',
  'Nestlé employs 300,000 people worldwide.',
  'Nestlé had 300,000 staff members.',
  'Nestlé has a workforce of 300,000.',
  'Nestlé has about 999,999 employees.',
  'Nestlé’s employee count stands at 300,000.',
  'Nestlé employed 300k workers around the world.',
  'Nestlé’s headcount is 300,000.',
  'Nestlé’s 300,000 employees need new skills.',
  'Nestlé and its 300,000 employees can benefit from training.',
  'Nestlé should train its 300,000 employees.',
  'Nestlé is based in Switzerland. Its 300,000 employees.',
  'With 300,000 employees, Nestlé needs a training plan.',
  '300,000 people work for Nestlé.',
  '300,000 workers are employed by Nestlé.',
  'The workforce at Nestlé stood at 300,000.',
]

export const uncertainFigures = [
  'with revenue of 95 billion francs',
  'its 300,000 employees',
  'Acme brings in CHF 120 billion a year.',
  'Nestlé’s supplier employs 300,000 people worldwide.',
  'Nestlé compares its revenue with revenue of 95 billion francs at Acme.',
  'Nestlé thinks Acme brings in CHF 120 billion a year.',
  'Acme says Nestlé had CHF 120 billion in revenue.',
  'Nestlé uses the revenue of 95 billion francs as a target.',
  'Nestlé works with a supplier with 300,000 employees.',
  'Nestlé’s customers employ 300,000 people.',
  'Nestlé is comparing costs with Acme and its 300,000 employees.',
  'With revenue of 95 billion francs, Acme can supply Nestlé.',
  'With 300,000 employees, Nestlé and Acme run joint training.',
  'With 300,000 employees, Nestlé supplier Acme is hiring.',
  'Nestlé brings in about CHF 90 billion a year.',
  'Nestlé employs roughly 271,000 people.',
  'Nestlé’s 270,000 employees need training.',
]

export const appointments = [
  'Please send your availability for a demo.',
  'send three dates for a follow-up meeting',
  'pick a slot',
  'pencil us in',
  'Could we schedule a call on Friday?',
  'Please call me on Tuesday.',
  'May I call your team tomorrow?',
  'Can we call on Monday at ten?',
  'Can we meet with Professor Perez tomorrow?',
  'Can we call Dr. Carter on Monday?',
  'Could we chat with our advisor by phone?',
  'Would you like to talk tomorrow about your pilot?',
  'Please share two dates for a call.',
  'Choose a slot on my calendar.',
  'Can we pencil in a short video call next Thursday?',
]

const claim = "Northwind's skills program trains internal teams in 4 half-day sessions [N-09]."
export const quoted = ["'" + claim + "'", '‘' + claim + '’', '"' + claim + '"', '“' + claim + '”']
export const altered = ['‘' + claim + "'", "'" + claim + '’', '‘' + claim.replace('4 half', '5 half') + '’']

export function checkProse(c: Case, expect: (label: string, pass: boolean, info?: string) => void) {
  const probe = (input: string) =>
    ledger(
      c,
      reference.replace(HEADINGS[2], () => input + '\n' + HEADINGS[2]),
    )
  const negatives = [...reported, ...objects]
  expect('independent non-contact examples', reported.length === 7 && new Set(negatives).size >= 107)
  for (const input of [...negatives, ...uncertainFigures]) {
    const result = probe(input)
    const line = result.lines.find((l) => l.sentence === input)
    expect(input, !!line && !line.values.length && line.unverified && result.checks.every((r) => r.pass))
  }
  for (const [inputs, expected] of [
    [wrongFigures, 'facts'],
    [appointments, 'meeting'],
    [quoted, ''],
    [altered, 'claims'],
  ] as const) {
    for (const input of inputs) {
      const result = probe(input)
      const failed = result.checks.filter((r) => !r.pass).map((r) => r.id)
      const line = result.lines.at(-3)!
      expect(
        input,
        failed.join() === expected &&
          line.unverified === !!expected &&
          !line.values.some((v) => ['revenue', 'employees'].includes(v.field)),
        failed.join(),
      )
    }
  }
  for (const input of wrongFigures) {
    const corrected = input
      .replace(/89\.9|120|95/g, '89.5')
      .replace(/300,000|999,999/g, '270,000')
      .replace('300k', '270k')
    expect(corrected, corrected !== input && probe(corrected).checks.every((r) => r.pass))
  }

  let caught = 0
  const supported = [4, 5, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24, 25, 27, 29, 31, 32, 33, 34, 35, 36]
  for (const [idx, input] of reviewRequests.entries()) {
    const result = probe(input)
    const line = result.lines.find((l) => l.sentence === input.replace(/\s+/g, ' '))
    const hit = !result.checks.find((r) => r.id === 'meeting')!.pass
    if (hit) caught++
    else console.log('  Review miss: ' + input)
    expect(
      input,
      !!line &&
        line.unverified &&
        !line.values.length &&
        hit === line.flags.has('meeting') &&
        (hit || !supported.includes(idx + 1)),
    )
  }
  expect('independent review requests', new Set(reviewRequests).size === 40)
  console.log('Review invitations caught: ' + caught + '/' + reviewRequests.length)
  console.log(
    negatives.length + ' independent negatives, ' + wrongFigures.length + ' wrong figures and their corrections',
  )
}
