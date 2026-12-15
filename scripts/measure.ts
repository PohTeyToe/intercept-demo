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
const heldOut = readFileSync('scripts/invitations-blind.txt', 'utf8').trim().split(/\r?\n/)
const seen: [string, string[], number][] = [
  ['Original', invitations, 50],
  ['Review four', reviewRequests, 40],
  ['Review five', probes.slice(108, 148), 40],
  ['Review six', sixth, 40],
  ['Review seven', salesAsks, 42],
  ['Review eight', seenEight, 50],
]

export function scoreInvitations(c: Case, expect: (label: string, pass: boolean) => void) {
  const prior = new Set(seen.flatMap(([, inputs]) => inputs))
  expect('held-out examples are distinct from the seen lists', heldOut.every((ask) => !prior.has(ask)))
  const fresh: [string, string[], number] = ['Round ten', heldOut, 50]
  for (const [name, inputs, size] of [...seen, fresh]) {
    expect(name + ' sample size', inputs.length === size && new Set(inputs).size === size)
    let caught = 0
    for (const ask of inputs) {
      const draft = reference.replace(HEADINGS[2], () => ask + '\n' + HEADINGS[2])
      const result = ledger(c, draft)
      const line = result.lines.find((l) => l.sentence === ask.replace(/\s+/g, ' '))
      const hit = result.checks.some((r) => r.id === 'meeting' && !r.pass)
      if (hit) caught++
      expect(
        name + ' marks the request or leaves it unverified: ' + ask,
        !!line?.unverified &&
          !line.values.length &&
          line.flags.has('meeting') === hit &&
          result.checks.every((r) => r.pass || r.id === 'meeting'),
      )
    }
    console.log(name + (inputs === heldOut ? ' (held out): ' : ' (seen): ') + caught + '/' + size)
  }
}
