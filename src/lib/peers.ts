import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, Run } from './types.ts'
import { allPass, approvedWording, runChecks, sentences } from './checks.ts'

export type Peer = (typeof vendor.customers)[number]

function story(draft: string, name: string) {
  return sentences(draft).find((line) => approvedWording(line)?.customer === name)
}

// Find the example removed for size and the one retained across both drafts.
// Neither a different approved claim nor a matching headcount proves a retry.
export function compareAttempts(c: Case, run: Run) {
  const [first, retry] = run.attempts
  if (
    !first ||
    first.pass ||
    !retry?.pass ||
    !allPass(retry.checks) ||
    !c.sheet.employees ||
    !c.band ||
    c.id !== run.caseId
  )
    return null
  const rejected = first.checks.find((ch) => ch.id === 'peers' && !ch.pass)
  const removed = vendor.customers.find(
    (p) => rejected?.spans.includes(p.name) && story(first.draft, p.name) && !retry.draft.includes(p.name),
  )
  const retained = vendor.customers.find((p) => story(first.draft, p.name) && story(retry.draft, p.name))
  if (!removed || !retained || removed.band === c.band || retained.band !== c.band) return null
  const reader = { name: c.sheet.name, employees: c.sheet.employees.value, year: c.sheet.employees.year, band: c.band }
  return {
    reader,
    removed,
    retained,
    difference: reader.employees - removed.employees,
    passages: [story(first.draft, removed.name)!, story(retry.draft, retained.name)!],
  }
}

// Isolate one peer for the what-if control. Only report the peer rule.
export function testPeer(c: Case, peer: Peer) {
  const claim = vendor.claims.find((cl) => cl.customer === peer.name)
  if (!claim) return null
  const line = claim.text.replace(/\.$/, '') + ' [' + claim.id + '].'
  const result = runChecks(c, line).find((ch) => ch.id === 'peers')
  if (!result || !approvedWording(line)) return null
  return { line, result, match: !!c.band && c.band === peer.band && result.pass }
}

// On the rejection we report the gap. On the retry we show actual staff.
export function peerHeadline(readerStaff: number, peerStaff: number, retry: boolean) {
  if (retry || readerStaff === peerStaff) return peerStaff.toLocaleString('en-US') + ' employees.'
  const gap = readerStaff - peerStaff
  return Math.abs(gap).toLocaleString('en-US') + (gap > 0 ? ' fewer' : ' more') + ' employees.'
}
