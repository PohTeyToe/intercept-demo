import { readFileSync } from 'node:fs'
import { ledger } from '../src/lib/ledger.ts'
import { HEADINGS } from '../src/lib/checks.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'
import { invitations } from './invitations.ts'
import { reviewRequests } from './review-requests.ts'
import { probes } from './review-five.ts'
import { invitations as sixth } from './review-six.ts'
import { salesAsks } from './contact-coverage.ts'
import { seenEight } from './review-eight.ts'

// Measure every invitation without teaching the checker which numbered
// examples it must catch. Separate labelled controls test rule boundaries.
function sample(file: string) {
  return readFileSync('scripts/' + file + '.txt', 'utf8').trim().split(/\r?\n/)
}
const author = 'Codex, written before the rule change'
const roundTen = sample('round10/invitations')
const roundEleven = sample('round11/invitations')
const innocent = sample('round11/innocent')
type Sample = [name: string, inputs: string[], size: number]
const seen: Sample[] = [
  ['Original', invitations, 50],
  ['Review four', reviewRequests, 40],
  ['Review five', probes.slice(108, 148), 40],
  ['Review six', sixth, 40],
  ['Review seven', salesAsks, 42],
  ['Review eight', seenEight, 50],
]

export function scoreInvitations(c: Case, expect: (label: string, pass: boolean) => void) {
  const prior = new Set(seen.flatMap(([, inputs]) => inputs))
  expect(author + ' distinct invitations', [...roundTen, ...roundEleven].every(text => !prior.has(text)))
  expect(author + ' separate samples', new Set([...roundTen, ...roundEleven, ...innocent]).size === 200)
  // Two round-eleven questions about Zoom and Teams were reclassified
  // as invitations in review ten. The 150 original texts are unchanged.
  const authored: Sample[] = [
    ['Round ten', roundTen, 50],
    ['Round eleven', roundEleven, 52],
    ['Round eleven controls', innocent, 98],
  ]
  function score([set, inputs, size]: Sample, provenance: string) {
    const name = set + ' (' + provenance + ')'
    expect(name + ' sample size', inputs.length === size && new Set(inputs).size === size)
    let held = 0
    for (const text of inputs) {
      const draft = reference.replace(HEADINGS[2], () => text + '\n' + HEADINGS[2])
      const result = ledger(c, draft)
      const line = result.lines.find((l) => l.sentence === text.replace(/\s+/g, ' '))
      const hit = result.checks.some((r) => r.id === 'meeting' && !r.pass)
      if (hit) held++
      expect(
        name + ' shows the verdict and unverified prose for ' + text,
        !!line?.unverified &&
          !line.values.length &&
          line.flags.has('meeting') === hit &&
          (inputs === innocent ? !hit : result.checks.every((r) => r.pass || r.id === 'meeting')),
      )
    }
    console.log(name + ': ' + held + '/' + size + ' meeting holds')
  }
  for (const group of seen) score(group, 'seen')
  for (const group of authored) score(group, author)
}
