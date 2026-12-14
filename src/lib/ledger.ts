import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, CheckResult } from './types.ts'
import { COUNTRIES, approvedWording, runChecks, sentences } from './checks.ts'
import { fmtCount, fmtMoney } from './format.ts'

// A mention tells us where to look, never that a whole sentence is true.
export const BACKING = {
  claim: 'Matches approved wording',
  sheet: 'Mentions a fact or reader answer',
  guide: 'Names a guide chapter',
  prose: 'Unverified prose',
  rejected: 'Flagged by a rule',
}
export type Backing = keyof typeof BACKING

const has = (s: string, w: string) =>
  new RegExp('(?<![\\p{L}\\p{N}])' + w.replace(/[.*+?^{}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'iu').test(s)

export function ledger(c: Case, draft: string, checks: CheckResult[] = runChecks(c, draft)) {
  const s = c.sheet
  const values = [
    s.country,
    ...(s.country ? (COUNTRIES[s.country] ?? []) : []),
    s.industry?.replace(/\s+industry$/i, ''),
    s.founded && String(s.founded),
    s.employees && fmtCount(s.employees),
    s.revenue && fmtMoney(s.revenue),
    c.reader.priority,
  ].filter((x): x is string => !!x)
  const flags = checks.filter((r) => !r.pass).flatMap((r) => r.spans)
  function backing(line: string): Backing {
    if (flags.some((span) => line.includes(span))) return 'rejected'
    if (approvedWording(line)) return 'claim'
    if (/N-\d+/i.test(line)) return 'prose'
    if (values.some((v) => has(line, v))) return 'sheet'
    if (vendor.chapters.some((ch) => has(line, 'Chapter ' + ch.n))) return 'guide'
    return 'prose'
  }
  return sentences(draft).map((sentence) => ({ sentence, backing: backing(sentence) }))
}
