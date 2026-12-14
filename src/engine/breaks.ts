// Quick edits for "Write your own version". Each one should trip a different check,
// except the last, which passes on purpose: no check can tell a false past or present fact in plain words.
import { fmtMoney } from '../lib/format.ts'
import type { Case } from '../lib/types.ts'

const beforeHeading = (t: string, heading: string, sentence: string) =>
  t.includes(heading) ? t.replace(new RegExp(`\\s*\\n(${heading})`), ` ${sentence}\n\n$1`) : `${t.trimEnd()} ${sentence}`

export const BREAKS: { label: string; apply: (t: string, c: Case) => string }[] = [
  { label: 'Ask for a meeting', apply: (t) => beforeHeading(t, '## Where to start in the guide', 'Can we book a meeting?') },
  {
    label: 'Inflate revenue',
    apply: (t, c) => {
      const m = t.match(/(\d+(?:\.\d+)?)(\s?(?:billion|million|trillion))/)
      return m ? t.replace(m[0], `${(Number(m[1]) * 1.2).toFixed(1)}${m[2]}`) : beforeHeading(t, '## What to focus on', `It reported revenue of ${c.sheet.revenue ? fmtMoney({...c.sheet.revenue, value:c.sheet.revenue.value*1.2}) : c.sheet.employees!.value}.`)
    },
  },
  { label: 'Add hype', apply: (t) => beforeHeading(t, '## Where to start in the guide', 'Northwind is the industry-leading choice.') },
  { label: 'Name drop', apply: (t, c) => beforeHeading(t, '## What to focus on', `${c.sheet.name} also works with Xiaomi.`) },
  { label: 'Invent a plan', apply: (t, c) => beforeHeading(t, '## What to focus on', `${c.sheet.name} plans to leave its main business.`) },
  { label: 'Invent a past event', apply: (t, c) => beforeHeading(t, '## What to focus on', `${c.sheet.name} left its main business last year.`) },
]
