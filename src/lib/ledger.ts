import type { Case } from './types.ts'
import { approvedWording, inspectDraft, HEADINGS, type Rules } from './checks.ts'

export const BACKING = {
  claim: 'Matches approved wording',
  restricted: 'Approved wording flagged by a rule',
  prose: 'Unverified prose',
  rejected: 'Flagged · unverified prose',
}

export function ledger(c: Case, draft: string, rules: Rules = {}) {
  const { checks, units } = inspectDraft(c, draft, rules)
  const blocks = units.map((unit) => {
    const { sentence, flags } = unit
    const heading = unit.heading && HEADINGS.includes(sentence)
    const claim = approvedWording(sentence, rules.pulled)
    const failed = flags.size > 0
    const backing: keyof typeof BACKING = claim ? (failed ? 'restricted' : 'claim') : failed ? 'rejected' : 'prose'
    const values = claim ? [] : unit.values.sort((a, b) => a.start - b.start)
    return { sentence, heading, flags, backing, values, recorded: unit.recorded, unverified: !claim && !heading }
  })
  const lines = blocks.filter((b) => !b.heading)
  return { checks, blocks, lines, unverified: lines.filter((line) => line.unverified).length }
}
export type Ledger = ReturnType<typeof ledger>
