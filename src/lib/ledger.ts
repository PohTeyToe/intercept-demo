// What backs each sentence of a draft. The six checks say what is wrong; this says what nothing checks.
// A sentence counts as backed only by something it carries: a library claim id, a value from the facts
// sheet or the reader's own answer, or a chapter of the guide. Everything else is plain prose that no check can verify.
import type { Case } from './types.ts'
import { COUNTRIES, sentences } from './checks.ts'
import { fmtCount, fmtMoney } from './format.ts'

export type Backing = 'claim' | 'sheet' | 'guide' | 'prose'
export const BACKING: Record<Backing, string> = {
  claim: 'library claim, word for word',
  sheet: 'uses a confirmed fact or reader answer',
  guide: 'points to a chapter',
  prose: 'plain prose, nothing checks it',
}

const has = (s: string, w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(s)

export function ledger(c: Case, draft: string): { sentence: string; backing: Backing }[] {
  const s = c.sheet
  const values = [
    s.country,
    ...(s.country ? (COUNTRIES[s.country] ?? []) : []),
    s.industry?.replace(/\s+industry$/i, ''),
    s.founded && String(s.founded),
    s.employees && fmtCount(s.employees),
    s.revenue && fmtMoney(s.revenue).replace(/^\D+/, '').split(' ')[0],
    c.reader.priority,
  ].filter((x): x is string => !!x)
  return sentences(draft).map((sentence) => ({
    sentence,
    backing: /N-\d{2}/.test(sentence)
      ? 'claim'
      : values.some((v) => has(sentence, v))
        ? 'sheet'
        : /\bchapters?\s+\d/i.test(sentence)
          ? 'guide'
          : 'prose',
  }))
}
