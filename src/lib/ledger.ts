import type { Case } from './types.ts'
import { approvedWording, inspectDraft, type Rules } from './checks.ts'

export const BACKING = {
  claim: 'Matches approved wording',
  restricted: 'Approved wording flagged by a rule',
  prose: 'Unverified prose',
  rejected: 'Flagged · unverified prose',
}

export function ledger(c: Case, draft: string, rules: Rules = {}) {
  const { checks, evidence, sentences } = inspectDraft(c, draft, rules)
  const failures = checks.filter(check => !check.pass)
  const lines = sentences.map(sentence => {
    // Only the full text of an active claim can account for an entire sentence.
    // A matching field, reader answer or chapter never clears the surrounding prose.
    const claim = approvedWording(sentence, rules.pulled)
    const flagged = failures.some(check =>
      (!claim || check.id === 'peers' || check.id === 'stage' || check.id === 'claims') &&
      check.spans.some(span => sentence.includes(span) && (!claim || span === claim.id || span === sentence || span === claim.customer))
    )
    const backing: keyof typeof BACKING = claim
      ? flagged ? 'restricted' : 'claim'
      : flagged ? 'rejected' : 'prose'
    const values = claim ? [claim.id] : [...(evidence.get(sentence) ?? [])]
    return { sentence, backing, values, unverified: !claim }
  })
  return { checks, lines, unverified: lines.filter(line => line.unverified).length }
}
