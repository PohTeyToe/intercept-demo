import { HEADINGS, sentences } from '../src/lib/checks.ts'
import { ledger } from '../src/lib/ledger.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'
import { assignments, scope } from './assignments.ts'
import { advice, contactProof, technical, missingParticipant } from './operations.ts'
import { probes, expected } from './review-five.ts'
import { controls } from './contact-controls.ts'
import { innocent, requests, missingParty, nonInvitations, salesAsks } from './contact-coverage.ts'
import { solo, invitations, contradictions, outside, ambiguous, bookings, modifierCases } from './review-six.ts'

type Expect = (label: string, pass: boolean, details?: string) => void

export function positiveProof(c: Case, expect: Expect) {
  const [before, after] = reference.split(HEADINGS[2])
  const start = sentences(before).length
  const tail = sentences(after).length
  function check(input: string, expected: string, verified = false, fields = '') {
    const result = ledger(
      c,
      reference.replace(HEADINGS[2], () => input + '\n' + HEADINGS[2]),
    )
    const failed = result.checks.filter((r) => !r.pass)
    const lines = result.lines.slice(start, -tail)
    expect(
      input,
      failed.map((r) => r.id).join() === expected &&
        lines.length > 0 &&
        (verified ? lines.every((l) => !l.unverified) : lines.some((l) => l.unverified)) &&
        lines.flatMap((l) => l.values.map((v) => v.field)).join() === fields,
      failed.map((r) => r.detail).join(', '),
    )
    return failed
  }
  let score = 0
  for (const [idx, input] of probes.entries()) {
    const n = idx + 1
    // These four have an independently matched subject and wrong revenue.
    const fields = n >= 149 && n <= 152 ? 'company' : ''
    const failed = check(input, expected(n), n >= 189 && n <= 193, fields)
    if (n === 178)
      expect('R178 unknown name only', failed[0]?.detail === 'name not on the facts sheet or in the vendor file: Acme')
    if (n >= 109 && n <= 148 && failed.some((r) => r.id === 'meeting')) score++
  }
  console.log('Fifth review invitations caught: ' + score + '/40')

  // Complete controls also require a visible prose warning and no underlines.
  const negatives = Object.values(controls).flat()
  expect('distinct hand-written non-contact examples', new Set(negatives).size === negatives.length)
  for (const input of [...solo, ...negatives, ...outside, ...ambiguous]) check(input, '')
  for (const input of contradictions) check(input, 'facts')
  for (const input of bookings) check(input, 'meeting')
  for (const { wrong, controls: variations } of modifierCases) {
    check(wrong, 'facts')
    for (const input of variations) check(input, '')
  }
  const nonContact = Object.values(innocent).flat()
  expect('four distinct controls per entry', new Set(nonContact).size === Object.keys(innocent).length * 4)
  for (const input of nonContact) check(input, '')
  for (const input of requests) check(input, 'meeting')
  for (const input of [...nonInvitations, ...missingParticipant, ...missingParty]) check(input, '')
  console.log(nonContact.length + ' new controls, ' + nonInvitations.length + ' independent non-invitations')

  for (const input of ['Our team will meet the deadline.', 'Our team will review the roadmap.']) {
    const failed = check(input, 'claims')
    expect(input + ' explains the hold', failed[0]?.detail === 'uncited vendor claim')
  }
  // Respect the precision actually printed, without treating a qualifier
  // as a verified match or the final zero in 90 as an extra rounding step.
  check("Nestlé's revenue was CHF 89 billion.", '', false, 'company,revenue')
  check("Nestlé's revenue was CHF 90 billion.", 'facts', false, 'company')
  check("Nestlé's revenue was about CHF 90 billion.", '')
  check("Nestlé's revenue was CHF 89.49 billion.", '', false, 'company,revenue')
  check("Nestlé's revenue was CHF 89.50 billion.", 'facts', false, 'company')
  check('Nestlé employs 0.27 million people.', '', false, 'company,employees')
  check('Nestlé employs 0.3 million people.', '', false, 'company,employees')
  check('Nestlé employs 270k people.', '', false, 'company,employees')
  check('Nestlé employs 271k people.', 'facts', false, 'company')
  check('Nestlé employs 300,000 people.', 'facts', false, 'company')
  check('Nestlé employs about 270,000 people.', '')
  check('Nestlé employs roughly 275,000 people.', '')

  function scoreSet(name: string, inputs: string[], first: number, unsupported: number[]) {
    let caught = 0
    for (const [i, input] of inputs.entries()) {
      const failed = check(input, unsupported.includes(first + i) ? '' : 'meeting')
      if (failed.some((r) => r.id === 'meeting')) caught++
    }
    console.log(name + ' review invitations caught: ' + caught + '/' + inputs.length)
  }
  scoreSet('Sixth', invitations, 304, [312, 319, 343])
  scoreSet('Seventh', salesAsks, 277, [284, 287, 290, 298, 300, 301, 309, 310, 313, 317, 318])
  console.log(negatives.length + ' hand-written controls, ' + solo.length + ' individual and boundary tasks')

  expect('distinct technical controls', new Set(technical).size >= 400)
  expect('distinct internal advice', new Set(advice).size >= 60)
  for (const input of [...technical, ...advice, ...scope]) check(input, '')
  for (const input of contactProof) check(input, 'meeting')
  expect('distinct ownership pairs', new Set(assignments.map((r) => r.text)).size >= 60)
  for (const { text, corrected, other, nearby, reported, unowned } of assignments) {
    check(text, 'facts')
    for (const control of [corrected, other, nearby, reported, unowned]) check(control, '')
  }
  console.log(
    technical.length +
      ' technical inputs, ' +
      advice.length +
      ' reader-only inputs, ' +
      assignments.length +
      ' ownership pairs with four extra controls each',
  )
}
