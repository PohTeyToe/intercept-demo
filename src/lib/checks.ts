// The schema gate and the six checks. Plain code: the same draft gets the same
// result every time. Used by the offline runner and live in the browser.
import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, CheckId, CheckResult, Stage } from './types.ts'

export const HEADINGS = ['## Where you stand', '## What to focus on', '## Where to start in the guide']
export const MIN_WORDS = 90
export const MAX_WORDS = 220

export const CHECKS: { id: CheckId; name: string; short: string; why: string }[] = [
  { id: 'schema', name: 'Schema', short: 'Schema', why: 'Three headings, 90 to 220 words, a final chapter reference and no links.' },
  { id: 'facts', name: '1. Facts match', short: 'Facts', why: 'Checks named fields, countries, partner names and plans against the sheet.' },
  { id: 'claims', name: '2. Claims from the library', short: 'Claims', why: 'Use approved wording and its citation.' },
  { id: 'specific', name: '3. Specific to them', short: 'Specific', why: 'Uses at least two facts from this company’s sheet.' },
  { id: 'meeting', name: '4. No meeting push', short: 'No meeting', why: 'No ask or offer for a call, meeting, demo, consultation or contact.' },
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
const MEETING = [
  /\bopen to (?:a |an )?(?:(?:short|brief|quick) )?(?:conversation|discussion|meeting|call|chat)\b/gi,
  /\b(?:reserve|make|set aside) time\b[^.?!\n]{0,45}?\bto (?:discuss|talk|meet|chat)\b/gi,
  /\b(?:is|would) (?:a |an )?(?:conversation|discussion|meeting|call|chat)\b[^.?!\n]{0,45}?\b(?:possible|work)\?/gi,
  /\b(can|could|shall|should|would|will|may)\s+(we|i|you)\b[^.?!\n]{0,35}?\b(meet|talk|chat|connect|call|meeting)\b/gi,
  /\b(meet (us|me|tomorrow|today|next|on|at)|let['’]?s (have a |set a )?(meeting|call|talk|chat|connect|meet)|available (for|to) (a )?(call|meet|meeting))\b/gi,
  /\b(book|schedule|set up|arrange|request|hop on|jump on|grab|join (me|us) for)\b[^.\n]{0,40}?\b(call|meeting|demo|chat|session|consultation|walkthrough|time to (meet|talk|chat))\b/gi,
  /\b(free|quick|short|brief|\d+-minute|introductory|discovery|no-obligation)\s+(call|meeting|demo|chat|consultation|session|assessment)\b/gi,
  /\b(consultations?|demos?)\b/gi,
  /\b(get in touch|reach out|contact (us|our|northwind)|talk to (us|our|a|an|northwind)|speak (with|to) (us|our|an?|northwind)|meet with)\b/gi,
  /\b(on a call|a call with|call us)\b/gi,
  /\b(attend|join|have|hold|plan|request|set up)\s+(?:a|an|the)?\s*(?:\w+\s+)?(meeting|call|session)\b/gi,
  /\b(e-?mail|call|phone|message|contact|ping|reply to|write to|text)\s+(me|us|our team|the team)\b/gi,
  /\b(meetings?|calls?)\s+with\s+(us|our|the team|northwind|me)\b/gi,
]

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
const QUALIFIER = /\b(over|above|more than|under|below|less than|fewer than|about|roughly|approximately|around)\s*$/i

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
  if (n.scale === 1 && !fraction && n.qualifier) {
    // "about 104,000" states thousands. An unqualified "104,000" is exact.
    const step = 10 ** (whole.match(/0+$/)?.[0].length ?? 0)
    return Math.round(source / step) * step === n.value
  }
  return String(Math.round(source / 10 ** places)) === digits
}

const wordRe = (w: string, flags = 'i') => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w)}(?![\\p{L}\\p{N}])`, flags + 'u')

/** Body text without headings, split into sentences. Decimals like 77.8 stay intact,
 *  and a citation written after the full stop ("... blocker. [N-05]") stays with its sentence. */
export function sentences(draft: string): string[] {
  const parts = draft
    .split('\n')
    .filter((l) => !HEADINGS.includes(l.trim()))
    .join('\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  const out: string[] = []
  for (const p of parts) {
    const lead = p.match(/^(?:[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]\s*)+/)
    if (lead && out.length) {
      out[out.length - 1] += ` ${lead[0].trim()}`
      const rest = p.slice(lead[0].length).trim()
      if (rest) out.push(rest)
    } else out.push(p)
  }
  return out
}

const CITE = /N-\d{2}/g
// Preserve character positions so field matches can be marked in the original text.
const mask = (text: string) => ' '.repeat(text.length)
const stripCites = (s: string) => s.replace(/[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]/g, mask)
const stripChapters = (s: string) => s.replace(/\bchapters?\s+\d(?:\s*(?:,|and|or|to|through|&|-|–)\s*\d)*/gi, mask)
// A question like "Can we meet?" asks for contact without making a vendor claim.
const isVendorSentence = (s: string) => {
  const withoutAsk = s
    .replace(/^(?:please )?(?:contact|call|email|message|phone) our team\b/i, '')
    .replace(/^(?:can|could|shall|should|would|will|may) we (?=(?:meet|talk|chat|call|connect|book|schedule|arrange|set up)\b)/i, '')
  return /\bNorthwind\b|\b(we|our|ours)\b|N-\d{2}/i.test(withoutAsk)
}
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
  ['founded', /\b(founded|founding|established|incorporated|since|dates? back|dating back|roots|history|started|began|formed|created|years? old)\b/gi],
  ['revenue', /\b(revenues?|sales|turnover|earnings|income)\b/gi],
  ['employees', /\b(employ\w*|staff\w*|people|workforce|headcount|workers|personnel)\b/gi],
]
/** The field the clause names closest to this number; "reported" counts only when nothing else is named. */
function fieldOf(clause: string, {raw, at}: NumTok): Field | null {
  let best: { f: Field; d: number } | null = null
  for (const [f, re] of FIELD_WORDS) {
    for (const m of clause.matchAll(re)) {
      const end = m.index! + m[0].length
      const d = end <= at ? at - end : Math.max(0, m.index! - (at + raw.length))
      if (!best || d < best.d) best = { f, d }
    }
  }
  if (best) return best.f
  return /\breport(ed|s)?\b/i.test(clause) ? 'revenue' : null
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
  'us', 'usd', 'eur', 'dkk', 'chf', 'sek', 'nok', 'xs', 's', 'm', 'l', 'xl',
])
function vocabulary(c: Case): Set<string> {
  const s = c.sheet
  return new Set([...BASE_VOCAB, ...wordsOf([s.name, s.legalName, s.country, s.industry, s.description, c.reader.priority].join(' '))])
}
// Capitalization alone is ambiguous. Look for the object of a named business relationship.
function namesIn(sent: string) {
  const relationship = /\b(?:works? with|partners? with|partnered with|owned by|acquired by|makes? [^.!?]{1,50} with)\s*:?\s+(\p{L}[\p{L}\p{N}]*)/giu
  return [...sent.matchAll(relationship)].map(m => m[1]).filter(name => /^\p{Lu}/u.test(name))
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

function customersIn(s: string) {
  return vendor.customers.filter((c) => wordRe(c.name).test(s) || wordRe(c.name.split(' ')[0], '').test(s))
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
  return stripCites(body).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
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
  return { id: 'schema', pass: !problems.length, detail: problems.length ? problems.join('; ') : `${words} words, three sections, chapter named`, spans }
}

/** Rule changes the visitor can make on the page. */
export interface Rules {
  /** Claim ids legal has pulled from the library. A draft that cites one fails check 2. */
  pulled?: readonly string[]
}

export function inspectDraft(c: Case, draft: string, rules: Rules = {}) {
  const evidence = new Map<string, { field: string; start: number; end: number }[]>()
  function record(sentence: string, field: string, value: string, start: number) {
    const spans = evidence.get(sentence) ?? []
    const end = start + value.length
    if (spans.some(span => span.start < end && start < span.end)) return
    spans.push({ field, start, end })
    evidence.set(sentence, spans)
  }
  const pulled = new Set(rules.pulled ?? [])
  const s = c.sheet
  const stage: Stage = c.reader.stage
  const sents = sentences(draft)
  const body = sents.join(' ')
  const res: Record<CheckId, { problems: string[]; spans: string[]; ok?: string }> = {
    schema: { problems: [], spans: [] },
    facts: { problems: [], spans: [] },
    claims: { problems: [], spans: [] },
    specific: { problems: [], spans: [] },
    meeting: { problems: [], spans: [] },
    peers: { problems: [], spans: [] },
    stage: { problems: [], spans: [] },
  }
  // Preserve the actual failing sentence when a value can be correct in one
  // field and incorrect in another. The saved check format only stores spans.
  const flagged = new Set<string>()
  const flagSpan = (span: string) => {
    for (const line of sents) if (line.includes(span)) flagged.add(line)
  }
  const fail = (id: CheckId, problem: string, span?: string, sentence?: string) => {
    res[id].problems.push(problem)
    if (!span) return
    res[id].spans.push(span)
    if (sentence) flagged.add(sentence)
    else flagSpan(span)
  }
  const used = new Set<string>()

  // 1. Facts match, and the number half of 2. Claims from the library.
  if (!wordRe(s.name, '').test(body)) fail('facts', `company name "${s.name}" not written as confirmed`)
  for (const name of c.confusables) if (wordRe(name).test(body)) fail('facts', `names a different company: ${name}`, name)
  const countryText = body.replace(CURRENCY_WORDS, ' ')
  for (const [country, adjectives] of Object.entries(COUNTRIES)) {
    const hit = [country, ...adjectives].map((w) => countryText.match(wordRe(w, 'i')))?.find(Boolean)
    if (!hit) continue
    if (country === s.country) used.add('country')
    else fail('facts', `country not on the sheet: ${hit[0]}`, hit[0])
  }
  const countries = s.country ? [s.country, ...(COUNTRIES[s.country] ?? [])] : []
  const industry = s.industry?.replace(/\s+industry$/i, '')
  const denial = denialOf(s.name, industry ? [...countries, industry] : countries)
  const sheetTerms: [string, RegExp][] = [
    ['company', wordRe(s.name, '')],
    ...countries.map((term): [string, RegExp] => ['country', wordRe(term)]),
    ['priority', wordRe(c.reader.priority)],
    ['stage', wordRe(c.reader.stage)],
  ]
  if (s.industry && industry) sheetTerms.push(['industry', wordRe(s.industry)], ['industry', wordRe(industry)])
  for (const sent of sents) {
    const text = sent.replace(CURRENCY_WORDS, mask)
    if (denial?.test(text)) fail('facts', 'a sentence that denies a confirmed fact', sent)
    const found = new Set<string>()
    for (const [field, pattern] of sheetTerms) {
      const match = text.match(pattern)
      if (match && !found.has(field)) {
        record(sent, field, match[0], match.index!)
        found.add(field)
      }
    }
  }
  const range = vendor.bands.find(b => b.id === c.band)?.label.replace(/\s+employees$/, '')
  for (const sent of sents) {
    // Only an exact library sentence can supply a number via its citation.
    if (approvedWording(sent)) continue
    const cleaned = stripChapters(stripCites(sent))
    const text = range ? cleaned.replace(range, mask) : cleaned
    let cursor = 0
    for (const clause of text.split(CLAUSE)) {
      const start = text.indexOf(clause, cursor)
      cursor = start + clause.length
      for (const n of numbers(clause)) {
        const field = fieldOf(clause, n)
        const plain = n.scale === 1 && !n.currencies.length && !n.percent && !n.qualifier && !n.written.includes('.')
        const isYear = (y?: number) => plain && y != null && n.value === y && yearContext(clause, n)
        const empOk = s.employees && !n.currencies.length && matchesAmount(n, s.employees.value)
        const revOk = s.revenue && matchesAmount(n, s.revenue.value)
        const matched = (key: Field) => {
          used.add(key)
          record(sent, key, n.raw, start + n.at)
        }
        const revenue = () => {
          if (n.currencies.some(currency => !sameCurrency(currency, s.revenue!.currency)))
            fail('facts', `revenue currency should be ${s.revenue!.currency}`, n.raw, sent)
          else matched('revenue')
        }
        if (field === 'founded') {
          if (plain && n.value === s.founded) matched('founded')
          else fail('facts', s.founded ? `${n.raw} is not the founded year (${s.founded})` : `${n.raw}: no founded year on the facts sheet`, n.raw, sent)
        } else if (field === 'revenue') {
          if (!s.revenue) fail('facts', `${n.raw}: no revenue on the facts sheet`, n.raw, sent)
          else if (isYear(s.revenue.year)) record(sent, 'revenue year', n.raw, start + n.at)
          else if (revOk) revenue()
          else fail('facts', `${n.raw} does not match the revenue on the sheet`, n.raw, sent)
        } else if (field === 'employees') {
          if (!s.employees) fail('facts', `${n.raw}: no employee count on the facts sheet`, n.raw, sent)
          else if (isYear(s.employees.year)) record(sent, 'employee year', n.raw, start + n.at)
          else if (empOk) matched('employees')
          else fail('facts', `${n.raw} does not match the employee count on the sheet`, n.raw, sent)
        } else if (isYear(s.founded)) matched('founded')
        else if (isYear(s.revenue?.year) || isYear(s.employees?.year)) continue
        else if (empOk) matched('employees')
        else if (revOk) revenue()
        else if (isVendorSentence(sent)) fail('claims', `number not in a cited claim: ${n.raw}`, n.raw, sent)
        else fail('facts', `number not on the facts sheet: ${n.raw}`, n.raw, sent)
      }
    }
  }
  // Check partners against the sheet and vendor vocabulary.
  const known = vocabulary(c)
  for (const sent of sents) {
    for (const name of namesIn(sent)) {
      if (!known.has(name.toLowerCase())) fail('facts', `name not on the facts sheet or in the vendor file: ${name}`, name, sent)
    }
  }

  // A plan or announcement about the reader's company is never on the sheet, so it fails.
  // Past and present facts in plain words still pass: no check can tell those from true ones.
  const plan = new RegExp(`(?:${escapeRe(s.name)}|\\bIt)(?:'s|’s)?\\s+(?:plans?|is planning|intends?|is going to|is expected to|is set to|announced|has announced|is preparing to|is considering|aims? to)\\b`, 'u')
  for (const sent of sents) {
    if (!isVendorSentence(sent) && plan.test(sent)) fail('facts', `a plan or announcement about ${s.name} that the facts sheet can't back`, sent)
  }

  // 2. Claims from the library.
  for (const sent of sents) {
    const cites = citesIn(sent)
    for (const id of cites) if (!CLAIMS.has(id)) fail('claims', `unknown claim id ${id}`, id)
    for (const id of new Set(cites)) if (pulled.has(id)) fail('claims', `${id} was pulled from the library`, sent)
    if (isVendorSentence(sent) && !cites.length) fail('claims', 'sentence about the vendor cites no claim', sent)
    // A cited sentence is the approved claim, word for word, so it can add nothing.
    const known = [...new Set(cites)].filter((id) => CLAIMS.has(id))
    if (known.length > 1) fail('claims', `one claim per sentence: ${known.join(', ')} share a sentence`, sent)
    else if (known.length === 1 && !approvedWording(sent)) {
      fail('claims', `${known[0]} is not in its approved wording`, sent)
    }
    for (const cust of customersIn(sent)) {
      const story = vendor.claims.find((cl) => cl.customer === cust.name)
      if (story && !cites.includes(story.id)) fail('claims', `${cust.name} named without its story ${story.id}`, cust.name, sent)
    }
    if (c.competitor) {
      for (const id of cites) if (CLAIMS.get(id)?.product) fail('claims', `${id} is a product claim; this reader is a competitor`, id)
    }
  }
  for (const m of body.matchAll(PUFFERY)) fail('claims', `unapproved claim word: ${m[0]}`, m[0])

  // 3. Specific to them.
  if (s.industry) {
    const term = s.industry.replace(/\s+industry$/i, '')
    if (wordRe(term).test(body)) used.add('industry')
  }
  const usedList = [...used]
  if (usedList.length < 2) fail('specific', `uses ${usedList.length} confirmed fact${usedList.length === 1 ? '' : 's'} (${usedList.join(', ') || 'none'}), needs 2`)
  else res.specific.ok = `uses ${usedList.length}: ${usedList.join(', ')}`

  // 4. No meeting push.
  // Combine overlapping phrases, e.g. "can we meet" and "meet tomorrow".
  const hits = MEETING.flatMap(re => [...body.matchAll(re)].map(m => ({ from:m.index, to:m.index+m[0].length })))
  const requests: typeof hits = []
  for (const hit of hits.sort((a,b) => a.from-b.from)) {
    const last = requests.at(-1)
    if (last && last.to > hit.from) last.to = Math.max(last.to,hit.to)
    else requests.push(hit)
  }
  for (const {from,to} of requests) {
    const text = body.slice(from,to)
    fail('meeting', `asks for contact: "${text}"`, text)
  }

  // 5. Peer-sized examples.
  const named = vendor.customers.filter((cu) => customersIn(body).includes(cu))
  for (const cu of named) {
    if (!c.band) fail('peers', `${cu.name} named, but this reader has no size band on file`, cu.name)
    else if (cu.band !== c.band) fail('peers', `${cu.name} is band ${cu.band}, reader is band ${c.band}`, cu.name)
  }
  if (!named.length) res.peers.ok = 'no example customers named'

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
  schema.spans.forEach(flagSpan)
  const out: CheckResult[] = [schema]
  for (const id of ['facts', 'claims', 'specific', 'meeting', 'peers', 'stage'] as CheckId[]) {
    const r = res[id]
    out.push({
      id,
      pass: !r.problems.length,
      detail: r.problems.length ? [...new Set(r.problems)].join('; ') : r.ok ?? 'pass',
      spans: [...new Set(r.spans)],
    })
  }
  return { checks: out, evidence, flagged, sentences: sents }
}

export function runChecks(c: Case, draft: string, rules: Rules = {}): CheckResult[] {
  return inspectDraft(c, draft, rules).checks
}

export const allPass = (r: CheckResult[]) =>
  r.length === CHECKS.length && CHECKS.every(({ id }) => r.some((result) => result.id === id && result.pass === true))
export const failedNames = (r: CheckResult[]) => r.filter((x) => !x.pass).map((x) => CHECKS.find((c) => c.id === x.id)!.name)
