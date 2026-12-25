// The schema gate and the six checks. Plain code: the same draft gets the same
// result every time. Used by the offline runner and live in the browser.
import annotations from '../../data/recorded-values.json' with { type: 'json' }
import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, CheckId, CheckResult, Stage } from './types.ts'

import { HEADINGS, parseDraft, unquote, type Unit } from './sentences.ts'
import { COUNTRIES } from './countries.ts'
import { meetingAsk } from './meeting.ts'
export { HEADINGS, COUNTRIES }

export const UNCITED_VENDOR = 'uncited vendor claim'
export const MIN_WORDS = 90
export const MAX_WORDS = 220

export const CHECKS: { id: CheckId; name: string; short: string; why: string }[] = [
  { id: 'schema', name: 'Schema', short: 'Schema', why: 'Three headings, 90 to 220 words, a final chapter reference and no links.' },
  { id: 'facts', name: '1. Facts match', short: 'Facts', why: 'Checks named fields, countries, partner names and plans against the sheet.' },
  { id: 'claims', name: '2. Claims from the library', short: 'Claims', why: 'Use approved wording and its citation.' },
  { id: 'specific', name: '3. Specific to them', short: 'Specific', why: 'Uses at least two facts from this company’s sheet.' },
  { id: 'meeting', name: '4. No meeting push', short: 'No meeting', why: 'Flags English asks and offers that match contact-request patterns.' },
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
  unquote(stripCites(s).trim()).replace(/[’‘]/g, "'").replace(/^[-*•]\s+/, '').replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim()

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
const QUALIFIER = /\b(over|above|more than|under|below|less than|fewer than|about|roughly|approximately|around|some|nearly|almost|circa|close to)\s*$/i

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
const citesIn = (s: string) => [...s.matchAll(CITE)].map((m) => m[0])

// A citation alone says nothing about the accuracy of the quoted wording.
export function approvedWording(sentence: string, pulled: readonly string[] = []) {
  const ids = citesIn(sentence)
  const claim = CLAIMS.get(ids[0])
  return ids.length === 1 && claim && !pulled.includes(claim.id) && normClaim(sentence) === normClaim(claim.text)
    ? claim
    : undefined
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
function namesIn(predicate: string) {
  const relationship =
    /^(?:also )?(?:(?:is|was) )?(?:works? with|partners? with|partnered with|owned by|acquired by|makes? [^.!?]{1,50} with)\s*:?\s+(\p{L}[\p{L}\p{N}]*)/giu
  return [...predicate.matchAll(relationship)].map((m) => m[1]).filter((name) => /^\p{Lu}/u.test(name))
}

// Bind a denial directly to a sheet value. An unrelated "not" in the
// sentence says nothing about the company's location or line of work.
function denialOf(industry: string | undefined, terms: string[]) {
  if (!terms.length) return null
  const profile = industry ? '(?:is a ' + escapeRe(industry) + '(?: industry)? company )?' : ''
  const predicate = String.raw`\b(?:is not|isn['’]t|not|does not (?:work|operate)|has no (?:operations|presence))\s+`
  const link = String.raw`(?:(?:based|located|headquartered|active)\s+)?(?:(?:in|from|part of)\s+)?(?:(?:the|a|an)\s+)?`
  return new RegExp('^' + profile + predicate + link + '(?:' + terms.map(escapeRe).join('|') + ')(?![\\p{L}\\p{N}])', 'iu')
}

type Field = 'founded' | 'employees' | 'revenue'
type Peer = (typeof vendor.customers)[number]
type Span = Unit['values'][number]
type Problem = { detail: string; span: string }
type Evidence = { values: Span[]; problems: Problem[]; approximate?: boolean }
const BOUNDS = new Set(['over', 'above', 'more than', 'under', 'below', 'less than', 'fewer than'])
const PLAN =
  /^(?:plans? to|is planning|will|intends? to|is going to|is expected to|is set to|announced|has announced|is preparing to|is considering|aims? to)(?= \p{L})/iu
const locations = new Map(
  Object.entries(COUNTRIES).flatMap(([country, adjectives]) =>
    [country, ...adjectives].map((term) => [term.toLowerCase(), country] as const),
  ),
)
const locationWord = new RegExp(
  '\\b(?:' + [...locations.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b',
  'gi',
)

// A closed grammar for one subject and a list of sheet fields. Parse into
// temporary evidence and commit nothing until every part has been consumed.
// # is a number, ~ the industry, @ a country and % a country adjective.
// Only the tokenizer can produce these slots in the relevant expressions.
const staffCount = /^(?:(?:has|had|with|lists|employs|employed) )?# (?:employees|people|workers|staff(?: members)?|personnel)$/i
const workforce = /^(?:(?:has|had|with) (?:an? )?)?(?:employee count|headcount|workforce|staff) (?:is|was|of|stands at|stood at|totals?|totalled|totaled) #(?: (?:people|employees|workers))?$/i
const sales = /^(?:(?:has|had|with|reported|reports|recorded|posted|generated|generates) )?(?:an? )?(?:annual |yearly )?(?:revenues?|sales|turnover)(?: (?:of|is|was|were|stands at|stood at|came to|reached|totals?|totalled|totaled|amounted to))? #$/i
const inSales = /^(?:(?:has|had|reported|reports|posted|generated|generates|earned|earns|brought in|brings in|recorded) )?# (?:in |of )?(?:annual |yearly )?(?:revenues?|sales|turnover)$/i

function measure(shape: string, amount: NumTok) {
  const staff = shape.replace(/ (?:worldwide|globally|around the world|across the globe)$/i, '')
  if (staffCount.test(staff) || workforce.test(staff) || /^(?:employs|employed) #$/i.test(staff)) return 'employees'
  const annual = shape.replace(/ (?:annually|yearly|a year|per year|each year)$/i, '')
  if (sales.test(annual) || inSales.test(annual)) return 'revenue'
  if (amount.currencies.length && /^(?:brings in|brought in|generates|generated) #$/i.test(annual)) return 'revenue'
}

const founding = /^(?:(?:is|was) )?(?:founded|established|incorporated)(?::| in)? #$/i
const dated = /(?: \(#\)| (?:in|as of|for) #)$/
const profile =
  /^(?:(?:is|was) )?(?:(?:an? |the )?(?:~ )?(?:company|business|firm) )?(?:(?:based|headquartered|located) )?(?:in|from) (?:the )?@$/i
const description = /^(?:is|was) (?:an? |the )?(?:% |~ )?(?:%|~)(?: company| business| firm)?$/i

function readFields(c: Case, sentence: string, prior?: string): Evidence | undefined {
  const { sheet: s } = c
  const name = [s.name, ...vendor.customers.map((p) => p.name)].find(
    (n) =>
      sentence.startsWith(n + ' ') ||
      sentence.startsWith(n + ',') ||
      sentence.startsWith(n + '’s ') ||
      sentence.startsWith(n + "'s "),
  )
  const continued = !name && prior &&
    sentence.match(/^(?:It |Its |The company |The sheet lists |(?=Founded:)|(?=Public records list its industry as ))/)
  const owner = name || (continued && prior)
  if (!owner) return
  const peer = vendor.customers.find((p) => p.name === owner)
  const start = name ? name.length : continued ? continued[0].length : 0
  const text = sentence.slice(start).replace(/[.]$/, '')
  if (!text || /[#@~;!?]/.test(text)) return
  const values: Span[] = []
  const problems: Problem[] = []
  const mark = (field: string, at: number, raw: string) => values.push({ field, start: at, end: at + raw.length })
  if (name) mark(peer ? 'mock peer' : 'company', 0, name)
  const industry = s.industry?.replace(/ industry$/i, '')
  const list = text.replace(/^(?:['’]s)?[ ,]+/, '')
  let approximate = false
  let cursor = text.length - list.length
  for (const part of list.split(/, (?:with |and )?| and (?:with )?| with /)) {
    const pos = text.indexOf(part, cursor)
    cursor = pos + part.length
    const offset = start + pos
    if (!part) return
    const tokens = numbers(part)
    if (tokens.length === 0) {
      if (peer || part.includes('%')) return
      const sector = industry && (part.match(wordRe(s.industry!)) ?? part.match(wordRe(industry)))
      let shape = part
      if (sector) {
        mark('industry', offset + sector.index!, sector[0])
        shape = part.slice(0, sector.index) + '~'.padEnd(sector[0].length) + part.slice(sector.index! + sector[0].length)
      }
      shape = shape
        .replace(locationWord, (word, idx) => {
          if (locations.get(word.toLowerCase()) === s.country) mark('country', offset + idx, word)
          else problems.push({ detail: 'country not on the sheet: ' + word, span: word })
          return locations.get(word.toLowerCase())?.toLowerCase() === word.toLowerCase() ? '@' : '%'
        })
        .replace(/\s+/g, ' ')
        .trim()
      if (!profile.test(shape) && !description.test(shape) && !/^Public records list its industry as ~$/.test(shape)) return
      continue
    }
    if (tokens.length > 2) return
    const [amount, year] = tokens
    const estimate = amount.qualifier && !BOUNDS.has(amount.qualifier)
    let shape = part
    for (const t of tokens.toReversed()) shape = shape.slice(0, t.at) + '#' + shape.slice(t.at + t.raw.length)
    if (year) {
      if (!dated.test(shape) || !/^\d{4}$/.test(year.raw)) return
      shape = shape.replace(dated, '')
    }
    const field = measure(shape, amount) ?? (founding.test(shape) ? 'founded' : undefined)
    if (!field || (year && (field === 'founded' || peer))) return
    if (estimate) {
      approximate = true
      if (uncertain(s, peer, field, amount)) continue
    }
    const result = compareValue(s, peer, field, amount)
    if (!result) return
    if ('error' in result) problems.push({ detail: result.error, span: amount.raw })
    else if (!estimate) mark(result.match, offset + amount.at, amount.raw)
    if (year && field !== 'founded') {
      if (s[field]?.year === year.value)
        mark(field === 'employees' ? 'employee year' : 'revenue year', offset + year.at, year.raw)
      else
        problems.push({
          detail:
            year.raw +
            ' does not match the ' +
            (field === 'employees' ? 'employee count' : 'revenue') +
            ' year on the sheet',
          span: year.raw,
        })
    }
  }
  return { values, problems, approximate }
}

// An estimate is never a match. Flag it only outside one unit of the
// second significant digit of the source, allowing for written rounding.
function uncertain(s: Case['sheet'], peer: Peer | undefined, field: Field, n: NumTok) {
  if (!n.qualifier || BOUNDS.has(n.qualifier)) return false
  const source = peer ? peer.employees : field === 'founded' ? undefined : s[field]?.value
  return !source || n.percent || matchesAmount(n, source) ||
    Math.abs(source - n.value) <= 10 ** (Math.floor(Math.log10(source)) - 1)
}

// Only detach a new clause or a reporting adjunct from an already complete
// assertion. Scope changes such as "including contractors" or "in Europe"
// are not statements of the company's total headcount.
const adjunct = /(?:,? (?:while|because|although|which|where|so it|as it|(?:and|but) (?:it|the company|is|has|will|can|needs|continues|operates|invests|plans|expects|reports|remains|runs|employs)) |, (?:making|giving|reflecting|representing|exceeding|surpassing|putting|leaving|according to|up from|down from|compared with) ).+$/i
const reportDate = / (?:in (?:its|the) (?:latest|annual|most recent) (?:report|filing|accounts)|(?:in|as of|for) \d{4}|\(\d{4}\))$/i

// Consume one modifier at a predicate boundary. Deleting time words
// anywhere in the sentence could turn a fragment into an assertion.
const modifier = /^(?:now|still|currently|today|presently|already|also) /i
const fieldSubject = /^((?:(?:annual|yearly) )?(?:employee count|headcount|workforce|staff|revenues?|sales|turnover) )(.*)$/i
const measureVerb = /^(?:has|had|lists|employs|employed|reports|reported|records|recorded|posted|generates|generated|earned|earns|brings|brought|is|was|were|stands|stood|totals?|totalled|totaled|came|reached|amounted) /i

function principal(shape: string, amount: NumTok) {
  const clause = shape
    .replace(adjunct, '')
    .replace(reportDate, '')
    .replace(/\b(?:total|global|worldwide) (?=workforce|headcount|employee count|staff|annual |sales|revenue|turnover)/gi, '')
    .replace(/\ba total of (?=#)/i, '')
    .trim()
  // Keep the original time phrases on complete statements, but never
  // remove a word from inside a number, field name or prepositional phrase.
  const datedClause = clause.replace(/ (is|was|were) (?:now|currently|today) #$/i, ' $1 #')
    .replace(/ (?:now|currently|today)$/i, '')
  if (datedClause !== clause) return measure(datedClause, amount)
  const [, subject = '', predicate = clause] = clause.match(fieldSubject) ?? []
  const verb = predicate.replace(modifier, '')
  if (verb !== predicate && measureVerb.test(verb)) return measure(subject + verb, amount)
  return measure(clause, amount)
}

// A principal assertion can contradict the sheet even when the full sentence
// is too complex to underline. Only the selected company can own the slot ~.
// Never carry ownership forward from these forms or award a highlight.
function proseProblem(s: Case['sheet'], sentence: string): Problem | undefined {
  if (/[#~!?]/.test(sentence) || !sentence.includes(s.name)) return
  const [n] = numbers(sentence)
  if (!n || n.percent) return
  const shape = (sentence.slice(0, n.at) + '#' + sentence.slice(n.at + n.raw.length))
    .replace(s.name, '~').replace(/\.$/, '').replace(/^(?:today|currently|now),? /i, '')
  const description = shape.match(/^With (.+?), ~ (?:is|has|employs|can|must|should|could|needs|faces|uses|requires|relies|operates)\b.+$/i)
    ?? shape.match(/^~, with (.+?), .+$/i)
  const owned = shape.match(/^~ (?:and|(?:should|must|can|could) (?:train|support|prepare|equip|help)) its (.+)$/i)
  const inverted = shape.match(/^(?:the )?((?:(?:annual|yearly|total|global) )?(?:revenues?|sales|turnover|headcount|employee count|workforce)) (?:of|at|for) ~ (.+)$/i)
  const direct = shape.match(/^~(?:['’]s)? (.+)$/)
  let field: Field | undefined
  if (description) field = principal(description[1], n)
  else if (/^(?:~['’]s|~ and its) # (?:employees|workers|staff) (?:are|have|need|work|use|make|can|will|should|must) .+$/i.test(shape) ||
           /^# (?:people|employees|workers) (?:work (?:at|for)|are employed by) ~(?: worldwide| globally)?$/i.test(shape)) {
    field = 'employees'
  } else if (owned) field = principal(owned[1], n)
  else if (inverted) field = principal(inverted[1] + ' ' + inverted[2], n)
  else if (direct) field = principal(direct[1], n)
  if (!field || uncertain(s, undefined, field, n)) return
  const result = compareValue(s, undefined, field, n)
  if (result && 'error' in result) return { detail: result.error, span: n.raw }
}

// Only the reader's principal values count towards specificity. A year
// can match independently, and a mock peer has no reporting year.
function compareValue(
  s: Case['sheet'],
  peer: Peer | undefined,
  field: Field,
  n: NumTok,
): { match: string } | { error: string } | undefined {
  const plain = n.scale === 1 && !n.currencies.length && !n.percent && !n.qualifier && !n.written.includes('.')
  if (peer) {
    if (field !== 'employees') return
    return !n.currencies.length && matchesAmount(n, peer.employees)
      ? { match: 'peer employees' }
      : { error: n.raw + ' does not match the headcount for ' + peer.name }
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
  if (!matchesAmount(n, measure.value) || (field === 'employees' && n.currencies.length)) {
    return { error: n.raw + ' does not match the ' + label + ' on the sheet' }
  }
  if (field === 'revenue' && s.revenue && n.currencies.some((currency) => !sameCurrency(currency, s.revenue!.currency))) {
    return { error: 'revenue currency should be ' + s.revenue.currency }
  }
  return { match: field }
}

// Original recordings contain descriptions and advice that the free-text
// grammar intentionally cannot parse. Store the transcribed field positions
// separately from grades. A transcript must match the case, the opening
// sentence, the position and the entire wording. Always recheck its values.
function parseTranscript(tagged: string) {
  const spans: Span[] = []
  let removed = 0
  const sentence = tagged.replace(/\{([^|{}]+)\|([^{}]+)\}/g, (tag, field, value, at) => {
    const start = at - removed
    spans.push({ field, start, end: start + value.length })
    removed += tag.length - value.length
    return value
  })
  return { sentence, spans }
}
const transcripts = new Map(
  Object.entries(annotations).map(
    ([id, records]) =>
      [
        id,
        records.map((record) =>
          record.map(([index, tagged]) => ({ index: Number(index), ...parseTranscript(String(tagged)) })),
        ),
      ] as const,
  ),
)

function recordedFields(c: Case, units: Unit[]) {
  const result = new Map<Unit, Evidence>()
  if (units[0]?.sentence !== HEADINGS[0]) return result
  const s = c.sheet
  const source: Record<string, (string | number | undefined)[]> = {
    company: [s.name],
    industry: [s.industry, s.industry?.replace(/ industry$/i, '')],
    country: [s.country, ...(COUNTRIES[s.country ?? ''] ?? [])],
    priority: [c.reader.priority],
    stage: [c.reader.stage],
    'employee year': [s.employees?.year],
    'revenue year': [s.revenue?.year],
  }
  for (const transcript of transcripts.get(c.id) ?? []) {
    if (transcript[0].sentence !== units[transcript[0].index]?.sentence) continue
    for (const { index, sentence, spans } of transcript) {
      const line = units[index]
      if (!line || line.sentence !== sentence) break
      const values: Span[] = []
      const problems: Problem[] = []
      for (const span of spans) {
        const { field, start, end } = span
        const value = sentence.slice(start, end)
        if (field === 'founded' || field === 'employees' || field === 'revenue') {
          const [amount] = numbers(value)
          if (!amount || amount.raw !== value) continue
          const match = compareValue(s, undefined, field, amount)
          if (match && 'error' in match) problems.push({ detail: match.error, span: value })
          else if (match) values.push(span)
        } else {
          if (source[field]?.some((v) => v != null && String(v).toLowerCase() === value.toLowerCase())) values.push(span)
        }
      }
      result.set(line, { values, problems })
    }
  }
  return result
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
  // "Chapter 12" is a made-up chapter, but "the first chapter 30 minutes" is not a chapter number.
  for (const m of draft.matchAll(/\b(?:(?:Chapters?|CHAPTERS?)\s+\d+|chapters?\s+\d\b)(?:\s*(?:,|and|or|to|through|&|-|–)\s*\d\b)*/g)) {
    for (const d of m[0].match(/\d+/g) ?? []) found.add(Number(d))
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
    industry,
    [s.country, ...(COUNTRIES[s.country ?? ''] ?? []), industry].filter((x): x is string => !!x),
  )
  const original = recordedFields(c, units)
  const known = vocabulary(c)
  let prior: string | undefined
  let countryUsed = false,
    industryUsed = false
  for (const unit of units) {
    const sent = unit.sentence
    if (unit.heading || approvedWording(sent)) {
      prior = undefined
      continue
    }
    const parsed = readFields(c, sent, prior)
    const fields = parsed ?? original.get(unit)
    unit.recorded = !parsed && !!fields
    const direct = sent.startsWith(s.name + ' ')
      ? sent.slice(s.name.length + 1)
      : prior === s.name && sent.startsWith('It ')
        ? sent.slice(3)
        : sent.match(new RegExp('^(?:As|With|By) [^,]+, ' + escapeRe(s.name) + ' (.+)$'))?.[1]
    if (direct) {
      if (denial?.test(direct)) fail('facts', 'a sentence that denies a confirmed fact', sent, unit)
      if (PLAN.test(direct))
        fail('facts', 'a plan or announcement about ' + s.name + " that the facts sheet can't back", sent, unit)
      for (const name of namesIn(direct)) {
        if (!known.has(name.toLowerCase()))
          fail('facts', 'name not on the facts sheet or in the vendor file: ' + name, name, unit)
      }
    }
    if (!fields) {
      const conflict = proseProblem(s, sent)
      if (conflict) fail('facts', conflict.detail, conflict.span, unit)
      prior = undefined
      continue
    }
    const named = fields.values.find((v) => v.field === 'company' || v.field === 'mock peer')
    if (!parsed) prior = undefined
    else if (named) prior = sent.slice(named.start, named.end)
    for (const problem of fields.problems) fail('facts', problem.detail, problem.span, unit)
    for (const span of fields.values) {
      if (span.field === 'country') countryUsed = true
      if (span.field === 'industry') industryUsed = true
      if (['founded', 'employees', 'revenue'].includes(span.field)) used.add(span.field)
      if (!fields.approximate) unit.values.push(span)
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
  for (const [index, unit] of units.entries()) {
    if (unit.heading) continue
    const sent = unit.sentence
    const request = meetingAsk(sent, units[index + 1]?.sentence)
    if (request) fail('meeting', 'asks for contact: "' + request + '"', request, unit)
    const cites = citesIn(sent)
    for (const id of cites) if (!CLAIMS.has(id)) fail('claims', 'unknown claim id ' + id, id, unit)
    for (const id of new Set(cites)) if (pulled.has(id)) fail('claims', id + ' was pulled from the library', sent, unit)
    if (
      !cites.length &&
      (/\bNorthwind\b/i.test(sent) ||
        (!request &&
          /^(?:we (?:offer|provide|deliver|guarantee|sell|help|build|support|trained|saved|cut)|our (?:product|platform|service|customers?|software|guide|team))\b/i.test(
            sent,
          )))
    )
      fail('claims', UNCITED_VENDOR, sent, unit)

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
