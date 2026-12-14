import type { Case } from './types.ts'
import { approvedWording, inspectDraft, type Rules } from './checks.ts'

export const BACKING = {
  claim: 'Matches approved wording',
  restricted: 'Approved wording flagged by a rule',
  prose: 'Unverified prose',
  rejected: 'Flagged · unverified prose',
}

export function ledger(c: Case, draft: string, rules: Rules = {}) {
  const { checks, evidence, flagged, sentences } = inspectDraft(c, draft, rules)
  const lines = sentences.map((sentence) => {
    // Only the full text of an active claim can account for an entire sentence.
    // A matching field, reader answer or chapter never clears the surrounding prose.
    const claim = approvedWording(sentence, rules.pulled)
    const failed = flagged.has(sentence)
    const backing: keyof typeof BACKING = claim ? (failed ? 'restricted' : 'claim') : failed ? 'rejected' : 'prose'
    const values = claim ? [] : (evidence.get(sentence) ?? []).sort((a, b) => a.start - b.start)
    return { sentence, backing, values, unverified: !claim }
  })
  return { checks, lines, unverified: lines.filter((line) => line.unverified).length }
}
