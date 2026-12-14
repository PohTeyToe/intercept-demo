// Approved fallback copy: a fixed template filled from the confirmed facts sheet.
// Shown when a model's third draft still fails a check.
import type { Case } from './types.ts'
import { fmtCount, fmtMoney } from './format.ts'
import vendor from '../../data/vendor.json' with { type: 'json' }

/** A library claim in its approved wording with its id, so a change to the library reaches the approved copy too. */
const claim = (id: string) => `${vendor.claims.find((c) => c.id === id)!.text.replace(/\.$/, '')} [${id}].`

const START: Record<Case['reader']['stage'], string> = {
  exploring:
    'Start with Chapter 1, Data foundations, then Chapter 2, Governance and risk. Both are written for teams that are still learning what AI readiness involves.',
  evaluating:
    'Start with Chapter 1, Data foundations, then Chapter 5, Building the business case. Together they cover what to check in your data and how to compare approaches.',
  deciding:
    'Start with Chapter 6, Pilot scoping checklist, then Chapter 5, Building the business case. Together they cover how to scope a first project and make the case for it.',
}

/** The approved copy. Claims legal has pulled are left out; a fixed sentence takes the place of the survey figure. */
export function fallback(c: Case, pulled: readonly string[] = []): string {
  const s = c.sheet
  const facts: string[] = []
  facts.push(s.country ? `${s.name} is based in ${s.country}.` : `This snapshot covers ${s.name}.`)
  if (s.founded) facts.push(`It was founded in ${s.founded}.`)
  if (s.industry) facts.push(`Public records list its industry as ${s.industry.replace(/\s+industry$/i, '')}.`)
  if (s.revenue) facts.push(`It reported revenue of ${fmtMoney(s.revenue)}${s.revenue.year ? ` in ${s.revenue.year}` : ''}.`)
  if (s.employees) facts.push(`It had ${fmtCount(s.employees)} employees${s.employees.year ? ` in ${s.employees.year}` : ''}.`)
  const has = (id: string) => !pulled.includes(id)
  const focus: string[] = []
  focus.push(
    has('N-05')
      ? claim('N-05')
      : 'Before choosing a model or a tool, find out who owns the data a first project would need and how the team would get access to it.',
  )
  if (has('N-13')) {
    focus.push(claim('N-13'))
    focus.push(`A useful first step for ${s.name} is to list the data sources that use case would touch, and who owns each one.`)
  } else {
    focus.push(`A useful first step for ${s.name} is to pick one first use case, list the data sources it would touch, and name who owns each one.`)
    focus.push('Then write down what a good first result would look like, so the team can tell when it is done.')
  }
  return `## Where you stand
${facts.join(' ')}

## What to focus on
${focus.join(' ')}

## Where to start in the guide
${START[c.reader.stage]}
`
}
