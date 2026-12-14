import type { Money, Headcount, Sheet } from './types.ts'

const CURRENCY: Record<string, string> = {
  euro: '€',
  'United States dollar': 'US$',
  'Danish krone': 'DKK ',
  'Swiss franc': 'CHF ',
  'Swedish krona': 'SEK ',
  'Norwegian krone': 'NOK ',
  'pound sterling': '£',
}

const SCALES: [number, string][] = [
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
]

/** "€77.8 billion": three significant figures, the form the model is asked to copy. */
export function fmtMoney(m: Money): string {
  const prefix = CURRENCY[m.currency] ?? `${m.currency} `
  for (const [size, word] of SCALES) {
    if (m.value >= size) return `${prefix}${Number((m.value / size).toPrecision(3))} ${word}`
  }
  return `${prefix}${m.value.toLocaleString('en-US')}`
}

export const fmtCount = (h: Headcount) => h.value.toLocaleString('en-US')

/** Facts as label/value rows, in the order the reader confirms them. */
export function sheetRows(s: Sheet): { key: string; label: string; value: string }[] {
  const rows = [{ key: 'name', label: 'Company', value: s.name }]
  if (s.country) rows.push({ key: 'country', label: 'Country', value: s.country })
  if (s.industry) rows.push({ key: 'industry', label: 'Industry', value: s.industry })
  if (s.founded) rows.push({ key: 'founded', label: 'Founded', value: String(s.founded) })
  rows.push({
    key: 'employees',
    label: 'Employees',
    value: s.employees ? `${fmtCount(s.employees)}${s.employees.year ? ` (${s.employees.year})` : ''}` : 'Not on file',
  })
  rows.push({
    key: 'revenue',
    label: 'Revenue',
    value: s.revenue ? `${fmtMoney(s.revenue)}${s.revenue.year ? ` (${s.revenue.year})` : ''}` : 'Not on file',
  })
  return rows
}
