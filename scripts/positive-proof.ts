import { HEADINGS, sentences } from '../src/lib/checks.ts'
import { ledger } from '../src/lib/ledger.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'
import { assignments, scope } from './assignments.ts'
import { advice, contactProof, technical } from './operations.ts'
import { probes, expected } from './review-five.ts'
import { controls } from './contact-controls.ts'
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
  // The last ten invitations use acts or topics beyond this grammar.
  let caught = 0
  for (const [idx, input] of invitations.entries()) {
    if (check(input, idx < 30 ? 'meeting' : '').some((r) => r.id === 'meeting')) caught++
  }
  console.log('Sixth review invitations caught: ' + caught + '/' + invitations.length)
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
