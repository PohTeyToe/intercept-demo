import { readFileSync } from 'node:fs'
import { HEADINGS } from '../../src/lib/checks.ts'
import { ledger } from '../../src/lib/ledger.ts'
import type { Case } from '../../src/lib/types.ts'
import { examples } from './examples.ts'

type Expect = (label: string, pass: boolean, details?: string) => void

// Review 10 by Claude Opus 5.5. Preserve the original row numbers. The
// reviewer excluded B5,6,38,40,42,45,54,55,57,58,122 from the controls.
function independent(group: string) {
  return readFileSync(new URL('./review-' + group + '.txt', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).map(row => {
      const space = row.indexOf(' ')
      return { id: row.slice(0, space), text: row.slice(space + 1) }
    })
}

export function reviewTen(company: Case, expect: Expect) {
  // Run the complete inputs in the same recording as the page. Several
  // controls span two sentences. A vendor claim can fail separately.
  const { shown } = JSON.parse(readFileSync('data/runs/opus/nestle.r1.json', 'utf8'))
  const heading = HEADINGS[2]
  const insertion = ledger(company, shown).blocks.findIndex(b => b.sentence === heading)
  const check = (text: string) => {
    const draft = shown.replace(heading, () => text + '\n' + heading)
    const result = ledger(company, draft)
    const failed = result.checks.filter(c => !c.pass).map(c => c.id)
    const added = result.blocks.slice(insertion, result.blocks.findIndex(b => b.sentence === heading))
    const unverified = added.length > 0 && added.every(b => b.unverified)
    return { hit: failed.includes('meeting'), failed, unverified }
  }

  for (const [name, group] of Object.entries(examples)) {
    for (const [label, inputs] of Object.entries(group)) {
      const tag = name + ' ' + label + ' (Codex, written before the rule change)'
      expect(tag + ' sample size', new Set(inputs).size >= 10)
      for (const text of inputs) {
        const { failed, unverified } = check(text)
        expect(tag + ' ' + text, unverified && failed.join() === (label === 'positive' ? 'meeting' : ''), failed.join())
      }
    }
  }

  for (const text of [
    'Could we connect via Teams tomorrow at 2 pm?',
    'Would you like to meet with our sales team?',
    'Are you free tomorrow for the meeting?',
    "Let's talk later today.",
    'Would you like to join the meeting on Friday?',
    "Let's meet with our sales team.",
  ]) expect(text, check(text).failed.join() === 'meeting')
  for (const text of ["Let's meet our team.", 'The meeting ran long.', 'The meeting is on Tuesday.']) {
    const { failed, unverified } = check(text)
    expect(text, !failed.length && unverified)
  }

  const controls = independent('innocent')
  const invitations = independent('invitations')
  expect('independent sample sizes', controls.length === 309 && invitations.length === 54)
  const claims = new Set(['A70', 'A98', 'A99', 'A139', 'B16', 'B17', 'B27', 'B28', 'B29'])
  let falseHolds = 0
  for (const { id, text } of controls) {
    const { hit, failed, unverified } = check(text)
    if (hit) falseHolds++
    expect('independent control ' + id + ' ' + text, !hit && unverified && failed.join() === (claims.has(id) ? 'claims' : ''))
  }

  // All 54 are invitations, including the misses. Preserve each previous
  // catch and require C25 (meet with our sales team) in this round.
  const previousMisses = new Set(['C3', 'C4', 'C10', 'C21', 'C25', 'C26', 'C27', 'C28', 'C29', 'C40', 'C49', 'C51', 'C53'])
  const missed = []
  for (const { id, text } of invitations) {
    const { hit, failed, unverified } = check(text)
    if (!hit) missed.push(id)
    expect('independent invitation ' + id + ' ' + text,
      unverified && (hit ? failed.join() === 'meeting' : previousMisses.has(id) && id !== 'C25' && !failed.length))
  }
  console.log('Independent review by Claude Opus 5.5: ' + falseHolds + '/309 innocent inputs held for contact, ' +
    (invitations.length - missed.length) + '/54 invitations caught. Missed ' + missed.join(', '))
}
