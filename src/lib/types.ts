export type Stage = 'exploring' | 'evaluating' | 'deciding'
export type BandId = 'XS' | 'S' | 'M' | 'L' | 'XL'

export interface Money {
  value: number
  currency: string
  year?: number
}

export interface Headcount {
  value: number
  year?: number
}

/** The facts the reader confirmed. Every value comes from one Wikidata item unless `staged` says otherwise. */
export interface Sheet {
  name: string
  legalName: string
  qid: string | null
  country?: string
  industry?: string
  founded?: number
  employees?: Headcount
  revenue?: Money
  description: string
}

export interface Reader {
  stage: Stage
  priority: string
}

export interface Case {
  id: string
  hard: boolean
  title: string
  /** What was staged on top of real data, shown on screen. Empty for plain cases. */
  staged: string
  sheet: Sheet
  reader: Reader
  band: BandId | null
  competitor: boolean
  confusables: string[]
  /** For the stale-fact case: id of the case with the corrected sheet. */
  correctedBy?: string
}

export type CheckId = 'schema' | 'facts' | 'claims' | 'specific' | 'meeting' | 'peers' | 'stage'

export interface CheckResult {
  id: CheckId
  pass: boolean
  detail: string
  /** Exact substrings of the draft that caused the failure. */
  spans: string[]
}

export interface Attempt {
  n: number
  /** What the reader sees: the model's text with each {{N-xx}} replaced by the approved claim. */
  draft: string
  /** The model's text as returned, when rendering changed it. */
  raw?: string
  checks: CheckResult[]
  pass: boolean
  ms: number
  costUsd: number | null
  error?: string
}

export interface Run {
  caseId: string
  model: string
  rep: number
  attempts: Attempt[]
  outcome: 'first-try' | 'after-retry' | 'fallback'
  shown: string
  shownChecks: CheckResult[]
  totalMs: number
  totalCostUsd: number | null
  finishedAt: string
}
