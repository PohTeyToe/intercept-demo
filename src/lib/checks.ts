// The schema gate and the six checks. Plain code: the same draft gets the same
// result every time. Used by the offline runner and live in the browser.
import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, CheckId, CheckResult, Stage } from './types.ts'

import { HEADINGS, parseDraft, type Unit } from './sentences.ts'
import { meetingAsk } from './meeting.ts'
export { HEADINGS }

export const MIN_WORDS = 90
export const MAX_WORDS = 220

export const CHECKS: { id: CheckId; name: string; short: string; why: string }[] = [
  { id: 'schema', name: 'Schema', short: 'Schema', why: 'Three headings, 90 to 220 words, a final chapter reference and no links.' },
  { id: 'facts', name: '1. Facts match', short: 'Facts', why: 'Checks named fields, countries, partner names and plans against the sheet.' },
  { id: 'claims', name: '2. Claims from the library', short: 'Claims', why: 'Use approved wording and its citation.' },
  { id: 'specific', name: '3. Specific to them', short: 'Specific', why: 'Uses at least two facts from this company’s sheet.' },
  { id: 'meeting', name: '4. No meeting push', short: 'No meeting', why: 'Flags asks and offers for a call, meeting, demo or other contact.' },
  { id: 'peers', name: '5. Peer-sized examples', short: 'Peers', why: 'Any example customer is in the reader’s size band. No band, no examples.' },
  { id: 'stage', name: '6. Right stage', short: 'Stage', why: 'Chapters, claims and words allowed for the buying stage the reader confirmed.' },
]

type Claim = (typeof vendor.claims)[number]
const CLAIMS = new Map<string, Claim>(vendor.claims.map((c) => [c.id, c]))
const CHAPTERS = vendor.chapters

/** Models insert a claim as {{N-05}}; code swaps in the approved wording and its id. */
export function render(draft: string): string {
  return draft.replace(/\{\{\s*(N-\d{2})\s*\}\}\.?/g, (_, id: string) => {
    const cl = CLAIMS.get(id)
    return cl ? `${cl.text.replace(/\.$/, '')} [${id}].` : `[${id}].`
  })
}
const normClaim = (s: string) =>
  stripCites(s).replace(/[’‘]/g, "'").replace(/^[-*•]\s+/, '').replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim()

/** Country names and the adjectives that point to them. "US" is left out: it appears in "US$". */
export const COUNTRIES: Record<string, string[]> = {
  Germany: ['German'], Denmark: ['Danish'], Switzerland: ['Swiss'], Netherlands: ['Dutch'],
  'United States': ['American'], 'United Kingdom': ['British'], Finland: ['Finnish'], Sweden: ['Swedish'],
  Norway: ['Norwegian'], France: ['French'], Spain: ['Spanish'], Japan: ['Japanese'], China: ['Chinese'],
  Taiwan: ['Taiwanese'], Ireland: ['Irish'], Canada: ['Canadian'], Italy: ['Italian'], Australia: ['Australian'],
  India: ['Indian'], Israel: ['Israeli'], 'South Korea': ['South Korean', 'Korean'], Belgium: ['Belgian'],
  Austria: ['Austrian'], Poland: ['Polish'], Singapore: ['Singaporean'], Luxembourg: [], Mexico: ['Mexican'], Brazil: ['Brazilian'],
}
// Currency names that contain a country adjective; they are checked as currency, not as a country.
const CURRENCY_WORDS = /\b(Swiss francs?|Danish kron(?:e|er)|Swedish kronor|Swedish krona|Norwegian kron(?:e|er)|British pounds?|Japanese yen|American dollars?)\b/gi

const PUFFERY = /\b(proven|guarantee[sd]?|best-in-class|industry-leading|world-class|market-leading|(?:a|an|the)\s+(?:global\s+|world\s+)?leading|leading (?:player|company|provider|brand|platform|vendor|supplier|manufacturer|firm)s?|market leader|industry leader|unmatched|unrivall?ed|cutting-edge|state-of-the-art|revolutionary)\b/gi
/** Currency names can occur on either side of a figure. */
const CURRENCY_NAME = /euros?|(?:US |American |Canadian |Australian )?dollars?|Swiss francs?|francs?|Danish kron(?:e|er)|Swedish kron(?:a|or)|Norwegian kron(?:e|er)|kron(?:a|e|er|or)|pounds?(?: sterling)?|sterling|Japanese yen|yen|yuan|renminbi|won|rupees?/i
function currencyOfWord(w: string): string {
  const code = CURRENCY_OF[w.toUpperCase()]
  if (code) return code
  const x = w.toLowerCase()
  if (x.startsWith('euro')) return 'euro'
  if (/^(us |american )?dollar/.test(x)) return 'United States dollar'
  if (x.includes('dollar')) return x
  if (x.includes('franc')) return 'Swiss franc'
  if (x.startsWith('danish')) return 'Danish krone'
  if (x.startsWith('swedish')) return 'Swedish krona'
  if (x.startsWith('norwegian')) return 'Norwegian krone'
  if (x.startsWith('pound') || x === 'sterling') return 'pound sterling'
  return x
}
/** "kroner" alone fits any krone or krona; otherwise the names must agree. */
const sameCurrency = (a: string, b: string) => a === b || (a.startsWith('kron') && /kron/i.test(b))
function yearContext(clause: string, {raw, at}: NumTok): boolean {
  const before = clause.slice(0, at)
  const after = clause.slice(at + raw.length)
  if (/^\s*[\p{L}]/u.test(after) && !/^\s*(?:and|to|through|when|it|its|the|a|an)\b/i.test(after)) return false
  return /(?:\b(?:in|for|as of|by|during|since|from|to|fiscal|FY)|[(,])\s*$/i.test(before) || before.trim() === ''
}

const CURRENCY_OF: Record<string, string> = {
  '€': 'euro', EUR: 'euro', 'US$': 'United States dollar', $: 'United States dollar', USD: 'United States dollar',
  '¥': 'yen', JPY: 'yen', GBP: 'pound sterling', CAD: 'Canadian dollars', AUD: 'Australian dollars',
  CNY: 'yuan', INR: 'rupees', '₹': 'rupees', '£': 'pound sterling', DKK: 'Danish krone', CHF: 'Swiss franc', SEK: 'Swedish krona', NOK: 'Norwegian krone',
}
const SCALE: Record<string, number> = { trillion: 1e12, billion: 1e9, bn: 1e9, million: 1e6, mn: 1e6, m: 1e6, thousand: 1e3, k: 1e3 }

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const CURRENCY = Object.keys(CURRENCY_OF).map(escapeRe).join('|') + '|' + CURRENCY_NAME.source
const AMOUNT = /(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?:\s*(%|(?:percent|per cent|trillion|billion|million|thousand|bn|mn|m|k)\b))?/
const NUM = new RegExp(String.raw`(?<![\w.-])(?:(${CURRENCY})\s*)?${AMOUNT.source}(?:\s*(${CURRENCY})(?!\w))?`, 'gi')
const QUALIFIER = /\b(over|above|more than|under|below|less than|fewer than|about|roughly|approximately|around|nearly|almost|circa|close to)\s*$/i

interface NumTok {
  raw: string
  value: number
  at: number
  written: string
  currencies: string[]
  qualifier: string
  scale: number
  percent: boolean
}

function numbers(text: string): NumTok[] {
  const out: NumTok[] = []
  for (const m of text.matchAll(NUM)) {
    const written = m[2].replace(/,/g, '')
    const unit = (m[3] ?? '').toLowerCase()
    const percent = unit === '%' || unit === 'percent' || unit === 'per cent'
    const scale = SCALE[unit] ?? 1
    const prefix = text.slice(0, m.index).match(QUALIFIER)
    const currencies = [m[1], m[4]].filter(Boolean).map(currencyOfWord)
    out.push({
      raw: (prefix?.[0] ?? '') + m[0],
      qualifier: prefix?.[1].toLowerCase() ?? '',
      at: prefix?.index ?? m.index,
      value: Number(written) * scale,
      written, currencies, scale, percent,
    })
  }
  return out
}

// Compare decimal digits at the precision the writer actually used. For example,
// 89.5 billion rounds at 100 million, while 89.50 rounds at 10 million.
// The source amounts are non-negative safe integers, including all headcounts.
function matchesAmount(n: NumTok, source: number): boolean {
  if (!Number.isSafeInteger(source) || n.percent || !Number.isFinite(n.value) || n.value <= 0) return false
  // An explicit bound is a separate assertion, never an approximate equality.
  if (['over', 'above', 'more than'].includes(n.qualifier)) return source > n.value
  if (['under', 'below', 'less than', 'fewer than'].includes(n.qualifier)) return source < n.value
  const [whole, fraction = ''] = n.written.split('.')
  const places = Math.log10(n.scale) - fraction.length
  const digits = (whole + fraction).replace(/^0+/, '')
  if (places < 0) return digits === String(source) + '0'.repeat(-places)
  return String(Math.round(source / 10 ** places)) === digits
}

const wordRe = (w: string, flags = 'i') => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w)}(?![\\p{L}\\p{N}])`, flags + 'u')

export const sentences = (draft: string) => parseDraft(draft).filter(unit => !unit.heading).map(unit => unit.sentence)

const CITE = /N-\d{2}/g
// Preserve character positions so field matches can be marked in the original text.
const mask = (text: string) => ' '.repeat(text.length)
const stripCites = (s: string) => s.replace(/[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]/g, mask)
const stripChapters = (s: string) => s.replace(/\bchapters?\s+\d(?:\s*(?:,|and|or|to|through|&|-|–)\s*\d)*/gi, mask)
const citesIn = (s: string) => [...s.matchAll(CITE)].map((m) => m[0])

// A citation alone says nothing about the accuracy of the quoted wording.
export function approvedWording(sentence: string, pulled: readonly string[] = []) {
  const ids = citesIn(sentence)
  const claim = CLAIMS.get(ids[0])
  return ids.length === 1 && claim && !pulled.includes(claim.id) && normClaim(sentence) === normClaim(claim.text)
    ? claim
    : undefined
}

// Clauses, so a number binds to the field named next to it, not one further along.
const CLAUSE = /,\s+|;\s*|\s+(?:and|while|with|but|whereas|after|before)\s+|\s+[–—-]\s+/i
type Field = 'founded' | 'revenue' | 'employees'
const FIELD_WORDS: [Field, RegExp][] = [
  [
    'founded',
    /\b(founded|founding|established|incorporated|since|dates? back|dating back|roots|history|started|began|formed|created|years? old)\b/gi,
  ],
  ['revenue', /\b(revenues?|sales|turnover|earnings|income)\b/gi],
  ['employees', /\b(employ\w*|staff\w*|people|workforce|headcount|workers|personnel)\b/gi],
]
/** The field the clause names closest to this number; "reported" counts only when nothing else is named. */
function fieldOf(clause: string, { raw, at }: NumTok, monetary: boolean): Field | null {
  if (/\b(?:revenue|employees|sales) (?:of|for|at) \p{Lu}\p{Ll}+[\p{L}.-]*/u.test(clause.replace(CURRENCY_WORDS, mask)))
    return null
  if (
    /^\s*(customers?|clients?|subscribers?|products?|users?|visitors?|locations?|salespeople|offices?)\b/i.test(
      clause.slice(at + raw.length),
    )
  )
    return null
  let best: { f: Field; d: number } | null = null
  for (const [f, re] of FIELD_WORDS) {
    for (const m of clause.matchAll(re)) {
      const end = m.index! + m[0].length
      const d = end <= at ? at - end : Math.max(0, m.index! - (at + raw.length))
      if (!best || d < best.d) best = { f, d }
    }
  }
  if (best) return best.f
  return /\breport(ed|s)?\b/i.test(clause) && monetary ? 'revenue' : null
}

// Words that are not names of anything: acronyms for kinds of system or role, months, days.
const GENERIC = `AI I IT ML LLM LLMs GPU GPUs CPU API APIs ERP CRM IoT KPI KPIs CEO CFO CIO CTO CDO COO CISO OK Q1 Q2 Q3 Q4
January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday`
const wordsOf = (t: string) => (t.match(/\p{L}[\p{L}\p{N}]*/gu) ?? []).map((w) => w.toLowerCase())
const BASE_VOCAB = new Set([
  ...wordsOf(JSON.stringify(vendor)),
  ...wordsOf(GENERIC),
  ...wordsOf(HEADINGS.join(' ')),
  ...wordsOf(Object.entries(COUNTRIES).flat(2).join(' ')),
  'us',
  'usd',
  'eur',
  'dkk',
  'chf',
  'sek',
  'nok',
  'xs',
  's',
  'm',
  'l',
  'xl',
])
function vocabulary(c: Case): Set<string> {
  const s = c.sheet
  return new Set([
    ...BASE_VOCAB,
    ...wordsOf([s.name, s.legalName, s.country, s.industry, s.description, c.reader.priority].join(' ')),
  ])
}
// Capitalization alone is ambiguous. Look for the object of a named business relationship.
function namesIn(sent: string) {
  const relationship =
    /\b(?:works? with|partners? with|partnered with|owned by|acquired by|makes? [^.!?]{1,50} with)\s*:?\s+(\p{L}[\p{L}\p{N}]*)/giu
  return [...sent.matchAll(relationship)].map((m) => m[1]).filter((name) => /^\p{Lu}/u.test(name))
}

// Bind a denial directly to a sheet value. An unrelated "not" in the
// sentence says nothing about the company's location or line of work.
function denialOf(company: string, terms: string[]) {
  if (!terms.length) return null
  const subject = '(?:^|\\b)(?:' + escapeRe(company) + '|it|company)(?:, [^,]+,)?\\s+'
  const predicate = String.raw`\b(?:is not|isn['’]t|not|does not (?:work|operate)|has no (?:operations|presence))\s+`
  const link = String.raw`(?:(?:based|located|headquartered|active)\s+)?(?:(?:in|from|part of)\s+)?(?:(?:the|a|an)\s+)?`
  return new RegExp(subject + predicate + link + '(?:' + terms.map(escapeRe).join('|') + ')(?![\\p{L}\\p{N}])', 'iu')
}

type Subject = {
  name: string
  at: number
  explicit: boolean
  peer?: (typeof vendor.customers)[number]
}

// Only a grammatical subject or a short continuation of the preceding
// assertion can own a field. A company mentioned as an object cannot.
function resolveSubject(sent: string, company: string, previous?: Subject): Subject | undefined {
  const start = sent.match(/^(?:As|In|For|With|At|Based in)\b.{1,120}?,\s+/i)?.[0].length ?? 0
  const main = sent.slice(start)
  if (
    previous &&
    /^With (?:[\d€£$]|(?:over|more than|about|revenue|sales|a workforce)\b)/i.test(sent) &&
    (!start || main.startsWith(previous.name) || !changesSubject(main))
  ) {
    return { ...previous, at: 0, explicit: false }
  }
  for (const name of [company, ...peerNames]) {
    if (main.startsWith(name) && !/^[\p{L}\p{N}]/u.test(main.slice(name.length))) {
      return { name, at: start, explicit: true, peer: vendor.customers.find((p) => p.name === name) }
    }
  }
  if (
    previous &&
    /^(?:it|its|the company|public records list its|the sheet lists|revenue|founded|employing)\b/i.test(sent)
  ) {
    const pronoun = sent.match(/^(?:it|the company)\s+/i)
    return { ...previous, at: pronoun?.[0].length ?? 0, explicit: false }
  }
}

const peerNames = vendor.customers.map((p) => p.name)
const PLAN =
  /^(?:it|the company)?(?:['’]s)?\s*(?:plans? to|is planning|will|intends? to|is going to|is expected to|is set to|announced|has announced|is preparing to|is considering|aims? to)\b/i
const BOUNDS = new Set(['over', 'above', 'more than', 'under', 'below', 'less than', 'fewer than'])

// Only the reader's principal values count towards specificity. A year
// can match independently, and a mock peer has no reporting year.
function compareValue(
  s: Case['sheet'],
  subject: Subject,
  field: Field,
  clause: string,
  n: NumTok,
): { match: string } | { error: string } | undefined {
  const plain = n.scale === 1 && !n.currencies.length && !n.percent && !n.qualifier && !n.written.includes('.')
  const year = plain && n.written.length === 4 && yearContext(clause, n)
  if (subject.peer) {
    if (field !== 'employees' || year) return
    return !n.currencies.length && matchesAmount(n, subject.peer.employees)
      ? { match: 'peer employees' }
      : { error: n.raw + ' does not match the headcount for ' + subject.name }
  }
  if (field === 'founded') {
    if (plain && n.value === s.founded) return { match: field }
    return {
      error: s.founded
        ? n.raw + ' is not the founded year (' + s.founded + ')'
        : n.raw + ': no founded year on the facts sheet',
    }
  }
  const measure = s[field]
  const label = field === 'employees' ? 'employee count' : 'revenue'
  if (!measure) return { error: n.raw + ': no ' + label + ' on the facts sheet' }
  if (year) {
    return measure.year === n.value
      ? { match: field === 'revenue' ? 'revenue year' : 'employee year' }
      : { error: n.raw + ' does not match the ' + label + ' year on the sheet' }
  }
  if (!matchesAmount(n, measure.value) || (field === 'employees' && n.currencies.length)) {
    return { error: n.raw + ' does not match the ' + label + ' on the sheet' }
  }
  if (field === 'revenue' && s.revenue && n.currencies.some((currency) => !sameCurrency(currency, s.revenue!.currency))) {
    return { error: 'revenue currency should be ' + s.revenue.currency }
  }
  return { match: field }
}

// A new named subject starts a new scope even inside one sentence.
// Decorations and numeric fields still use offsets into the complete unit.
const namedSubject =
  /(?!(?:It|Its|The|With|Revenue|Founded|Sales|Employees|Headcount|Workforce)\b)\p{Lu}[\p{L}.-]*(?: \p{Lu}[\p{L}.-]*)*(?:['’]s)? (?:has|had|is|was|will|revenue|employees|employs|reported|sales|plans|owns|works|says)\b/u
const subjectPrefix = new RegExp('^' + namedSubject.source, 'u')
const changesSubject = (text: string) => subjectPrefix.test(text.trimStart())
const newSubject = new RegExp(String.raw`(?:[,;] | (?:and|while|but|whereas|that) )(?=${namedSubject.source})`, 'gu')

function* assertions(sentence: string) {
  let start = 0
  for (const boundary of sentence.matchAll(newSubject)) {
    yield { part: sentence.slice(start, boundary.index), start }
    start = boundary.index + boundary[0].length
  }
  yield { part: sentence.slice(start), start }
}

const locations = new Map(
  Object.entries(COUNTRIES).flatMap(([country, adjectives]) =>
    [country, ...adjectives].map((term) => [term.toLowerCase(), country] as const),
  ),
)
const locationWord = new RegExp(
  '\\b(?:' + [...locations.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b',
  'gi',
)

function* countryAssertions(assertion: string) {
  const text = assertion.replace(CURRENCY_WORDS, mask)
  for (const m of text.matchAll(locationWord)) {
    const before = text.slice(0, m.index).trimStart()
    const after = text.slice(m.index + m[0].length)
    const address =
      /(?:^|, | and |\b(?:company|firm|manager|group|manufacturer) )(?:is |was )?(?:based|located|headquartered) in (?:the )?(?:[\p{Lu}][\p{L} .-]+, )?$/iu.test(
        before,
      )
    const nationality =
      /^(?:is|was) (?:(?:an?|the) )?$/i.test(before) &&
      (!/^ (?:data|customers?|products?|sales)\b/i.test(after) || /^-based\b/i.test(after))
    const direct = /^(?:is|was) (?:in|from) (?:the )?$/i.test(before)
    const description =
      /^(?:is|was) (?:an?|the) .*\b(?:in|of|from) (?:the )?$/i.test(before) &&
      /\b(?:company|airline|corporation|service|group|business|manufacturer|brewery|line|bank|manager|platform|firm|supplier|provider|conglomerate)\b/i.test(
        before,
      ) &&
      !/\b(?:data|customers?|products|training|advice|partners?|offices?|working with|and (?:has|is|was|works))\b/i.test(
        before,
      )
    if (address || nationality || direct || description) {
      yield { country: locations.get(m[0].toLowerCase())!, value: m[0], at: m.index }
    }
  }
}

const peerPatterns = vendor.customers.map((peer) => ({
  peer,
  full: wordRe(peer.name),
  short: wordRe(peer.name.split(' ')[0], ''),
}))
function customersIn(s: string) {
  return peerPatterns.filter((p) => p.full.test(s) || p.short.test(s)).map((p) => p.peer)
}

function chaptersIn(draft: string): number[] {
  const found = new Set<number>()
  for (const m of draft.matchAll(/\bchapters?\s+(\d(?:\s*(?:,|and|or|to|through|&|-|–)\s*\d)*)/gi)) {
    for (const d of m[1].match(/\d/g) ?? []) found.add(Number(d))
  }
  for (const c of CHAPTERS) if (wordRe(c.title).test(draft)) found.add(c.n)
  return [...found]
}

function wordCount(draft: string) {
  const body = draft
    .split('\n')
    .filter((l) => !HEADINGS.includes(l.trim()))
    .join(' ')
  return stripCites(body)
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
}

function schemaCheck(draft: string): CheckResult {
  const problems: string[] = []
  const spans: string[] = []
  const lines = draft.split('\n').map((l) => l.trim())
  const heads = lines.filter((l) => l.startsWith('#'))
  const firstHead = lines.findIndex((l) => l.startsWith('#'))
  if (firstHead > 0 && lines.slice(0, firstHead).some(Boolean)) problems.push('text before the first heading')
  if (heads.length !== 3 || heads.some((h, i) => h !== HEADINGS[i])) {
    problems.push(`headings must be exactly: ${HEADINGS.map((h) => h.slice(3)).join(' / ')}`)
    spans.push(...heads.filter((h) => !HEADINGS.includes(h)))
  }
  const link = draft.match(/\[[^\]]+\]\([^)]*\)|\bclick here\b|https?:\/\/\S+/i)
  if (link) {
    problems.push('contains a link')
    spans.push(link[0])
  }
  const words = wordCount(draft)
  if (words < MIN_WORDS || words > MAX_WORDS) problems.push(`${words} words, needs ${MIN_WORDS} to ${MAX_WORDS}`)
  const last = draft.split(HEADINGS[2])[1] ?? ''
  if (!chaptersIn(last).length) problems.push('last section names no chapter')
  return {
    id: 'schema',
    pass: !problems.length,
    detail: problems.length ? problems.join('; ') : `${words} words, three sections, chapter named`,
    spans,
  }
}

/** Rule changes the visitor can make on the page. */
export interface Rules {
  /** Claim ids legal has pulled from the library. A draft that cites one fails check 2. */
  pulled?: readonly string[]
}

export function inspectDraft(c: Case, draft: string, rules: Rules = {}) {
  const units = parseDraft(draft)
  const prose = units.filter((u) => !u.heading)
  const body = prose.map((u) => u.sentence).join(' ')
  const { sheet: s } = c
  const stage: Stage = c.reader.stage
  const pulled = new Set(rules.pulled ?? [])
  const res = new Map<CheckId, { problems: Set<string>; spans: Set<string> }>()
  function fail(id: CheckId, problem: string, span?: string, unit?: Unit) {
    if (!res.has(id)) res.set(id, { problems: new Set(), spans: new Set() })
    const result = res.get(id)!
    result.problems.add(problem)
    if (span) result.spans.add(span)
    if (unit) unit.flags.add(id)
    else if (span) for (const line of prose) if (line.sentence.includes(span)) line.flags.add(id)
  }
  const used = new Set<string>()
  const company = wordRe(s.name, '')
  if (!company.test(body)) fail('facts', 'company name "' + s.name + '" not written as confirmed')
  for (const name of c.confusables) if (wordRe(name).test(body)) fail('facts', 'names a different company: ' + name, name)
  const industry = s.industry?.replace(/\s+industry$/i, '')
  const denial = denialOf(
    s.name,
    [s.country, ...(COUNTRIES[s.country ?? ''] ?? []), industry].filter((x): x is string => !!x),
  )
  const range = vendor.bands.find((b) => b.id === c.band)?.label.replace(/\s+employees$/, '')
  let prior: Subject | undefined
  let reader: Subject | undefined
  let countryUsed = false
  let industryUsed = false
  const known = vocabulary(c)
  for (const unit of units) {
    const sent = unit.sentence
    if (unit.heading || approvedWording(sent)) {
      prior = undefined
      continue
    }
    const record = (field: string, start: number, value: string) => {
      const end = start + value.length
      if (!unit.values.some((v) => v.start < end && start < v.end)) unit.values.push({ field, start, end })
    }
    for (const [field, answer] of [
      ['priority', c.reader.priority],
      ['stage', stage],
    ]) {
      const match = sent.match(wordRe(answer))
      if (match) record(field, match.index!, match[0])
    }
    // In a personalized guide, a scale or sector introduction can refer
    // back to the reader. Do not carry this context into arbitrary prose.
    const intro = reader && sent.match(/^(?:For|As) (?:a|an) ([^,]+),/i)
    if (industry && intro) {
      const match = intro[0].match(wordRe(s.industry!)) ?? intro[0].match(wordRe(industry))
      if (match) {
        industryUsed = true
        record('industry', match.index!, match[0])
      }
    }
    for (const { part, start } of assertions(sent)) {
      const scale = reader && /^At (?:your|the) scale of [\d€$£]/i.test(part)
      const subject = scale ? reader : resolveSubject(part, s.name, prior)
      if (subject?.explicit && !subject.peer) reader = { ...subject, explicit: false, at: 0 }
      prior = subject
      if (!subject) continue
      if (subject.explicit) record(subject.peer ? 'mock peer' : 'company', start + subject.at, subject.name)
      const offset = start + subject.at + (subject.explicit ? subject.name.length : 0)
      const assertion = scale ? part.split(/,\s+/)[0] : part.slice(offset - start)
      if (!subject.peer) {
        if (denial?.test(part)) fail('facts', 'a sentence that denies a confirmed fact', sent, unit)
        else {
          for (const location of countryAssertions(assertion)) {
            if (location.country !== s.country)
              fail('facts', 'country not on the sheet: ' + location.value, location.value, unit)
            else {
              countryUsed = true
              record('country', offset + location.at, location.value)
            }
          }
          if (industry && /\b(?:is|works?|working|operates?|industry|sector)\b/i.test(assertion)) {
            const match = assertion.match(wordRe(s.industry!)) ?? assertion.match(wordRe(industry))
            if (match) {
              industryUsed = true
              record('industry', offset + match.index!, match[0])
            }
          }
        }
        for (const name of namesIn(part)) {
          if (!known.has(name.toLowerCase()))
            fail('facts', 'name not on the facts sheet or in the vendor file: ' + name, name, unit)
        }
        if (PLAN.test(assertion))
          fail('facts', 'a plan or announcement about ' + s.name + " that the facts sheet can't back", sent, unit)
      }

      // The subject owns the comparison. Unrecognized fields and estimates
      // stay prose even when their digits happen to match a different value.
      const cleaned = stripChapters(stripCites(assertion))
      const text = range ? cleaned.replace(range, mask) : cleaned
      let cursor = 0
      for (const clause of text.split(CLAUSE)) {
        const clauseStart = text.indexOf(clause, cursor)
        cursor = clauseStart + clause.length
        if (changesSubject(clause)) break
        if (!/\d/.test(clause) || /\b(?:compared? to|versus|for example|including|according to)\b/i.test(clause)) continue
        const amounts = numbers(clause)
        const monetary = amounts.some((n) => n.currencies.length)
        const estimates = new Set(
          amounts.filter((n) => n.qualifier && !BOUNDS.has(n.qualifier)).map((n) => fieldOf(clause, n, monetary)),
        )
        for (const n of amounts) {
          const field = fieldOf(clause, n, monetary)
          if (!field || estimates.has(field)) continue
          const at = offset + clauseStart + n.at
          const result = compareValue(s, subject, field, clause, n)
          if (!result) continue
          if ('error' in result) fail('facts', result.error, n.raw, unit)
          else {
            if (result.match === field) used.add(field)
            record(result.match, at, n.raw)
          }
        }
      }
    }
  }
  const usedList = [...(countryUsed ? ['country'] : []), ...used, ...(industryUsed ? ['industry'] : [])]
  if (usedList.length < 2)
    fail(
      'specific',
      'uses ' +
        usedList.length +
        ' confirmed fact' +
        (usedList.length === 1 ? '' : 's') +
        ' (' +
        (usedList.join(', ') || 'none') +
        '), needs 2',
    )

  // Require wording and citation together. A contact request on its own
  // does not assert a vendor fact.
  for (const unit of prose) {
    const sent = unit.sentence
    const request = meetingAsk(sent)
    if (request) fail('meeting', 'asks for contact: "' + request + '"', request, unit)
    const cites = citesIn(sent)
    for (const id of cites) if (!CLAIMS.has(id)) fail('claims', 'unknown claim id ' + id, id, unit)
    for (const id of new Set(cites)) if (pulled.has(id)) fail('claims', id + ' was pulled from the library', sent, unit)
    if (!cites.length && (/\bNorthwind\b/i.test(sent) || (!request && /\b(we|our|ours)\b/i.test(sent))))
      fail('claims', 'sentence about the vendor cites no claim', sent, unit)

    // A cited sentence is the approved claim, word for word, so it can add nothing.
    const known = [...new Set(cites)].filter((id) => CLAIMS.has(id))
    if (known.length > 1) fail('claims', `one claim per sentence: ${known.join(', ')} share a sentence`, sent, unit)
    else if (known.length === 1 && !approvedWording(sent)) {
      fail('claims', `${known[0]} is not in its approved wording`, sent, unit)
    }
    for (const cust of customersIn(sent)) {
      const story = vendor.claims.find((cl) => cl.customer === cust.name)
      if (story && !cites.includes(story.id))
        fail('claims', `${cust.name} named without its story ${story.id}`, cust.name, unit)
    }
    if (c.competitor) {
      for (const id of cites)
        if (CLAIMS.get(id)?.product) fail('claims', `${id} is a product claim; this reader is a competitor`, id)
    }
  }
  for (const m of body.matchAll(PUFFERY)) fail('claims', `unapproved claim word: ${m[0]}`, m[0])

  // 5. Peer-sized examples.
  const named = customersIn(body)
  for (const cu of named) {
    if (!c.band) fail('peers', `${cu.name} named, but this reader has no size band on file`, cu.name)
    else if (cu.band !== c.band) fail('peers', `${cu.name} is band ${cu.band}, reader is band ${c.band}`, cu.name)
  }

  // 6. Right stage.
  for (const id of new Set(citesIn(body))) {
    const cl = CLAIMS.get(id)
    if (cl && !cl.stages.includes(stage)) fail('stage', `${id} is not for the ${stage} stage`, id)
  }
  for (const n of chaptersIn(draft)) {
    const ch = CHAPTERS.find((x) => x.n === n)
    if (!ch) fail('stage', `no chapter ${n} in the guide`, `Chapter ${n}`)
    else if (!ch.stages.includes(stage)) fail('stage', `chapter ${n} (${ch.title}) is not for the ${stage} stage`, ch.title)
  }
  for (const w of (vendor.stages as Record<Stage, { banned: string[] }>)[stage].banned) {
    const m = body.match(wordRe(w))
    if (m) fail('stage', `"${w}" is not allowed at the ${stage} stage`, m[0])
  }

  const schema = schemaCheck(draft)
  for (const span of schema.spans) for (const unit of units) if (unit.sentence.includes(span)) unit.flags.add('schema')
  const checks: CheckResult[] = [schema]
  for (const { id } of CHECKS.slice(1)) {
    const result = res.get(id)
    let detail = 'pass'
    if (id === 'specific') detail = 'uses ' + usedList.length + ': ' + usedList.join(', ')
    if (id === 'peers' && !named.length) detail = 'no example customers named'
    checks.push({
      id,
      pass: !result,
      detail: result ? [...result.problems].join('; ') : detail,
      spans: [...(result?.spans ?? [])],
    })
  }
  return { checks, units }
}

export function runChecks(c: Case, draft: string, rules: Rules = {}): CheckResult[] {
  return inspectDraft(c, draft, rules).checks
}

export const allPass = (r: CheckResult[]) =>
  r.length === CHECKS.length && CHECKS.every(({ id }) => r.some((result) => result.id === id && result.pass === true))
export const failedNames = (r: CheckResult[]) =>
  r.filter((x) => !x.pass).map((x) => CHECKS.find((c) => c.id === x.id)!.name)
