// The schema gate and the six checks. Plain code: the same draft gets the same
// result every time. Used by the offline runner and live in the browser.
import vendor from '../../data/vendor.json' with { type: 'json' }
import type { Case, CheckId, CheckResult, Stage } from './types.ts'

export const HEADINGS = ['## Where you stand', '## What to focus on', '## Where to start in the guide']
export const MIN_WORDS = 90
export const MAX_WORDS = 220

export const CHECKS: { id: CheckId; name: string; short: string; why: string }[] = [
  { id: 'schema', name: 'Schema', short: 'Schema', why: 'Three headings in order, 90 to 220 words, a chapter named in the last section, no links. A gate before the six checks, not a seventh check.' },
  { id: 'facts', name: '1. Facts match', short: 'Facts', why: 'Company name as confirmed. Each number matches the sheet field its clause names (founded, revenue, employees, and their years). Every country and every name mid-sentence is on the sheet or in the vendor file. No plans or announcements about the company.' },
  { id: 'claims', name: '2. Claims from the library', short: 'Claims', why: 'A sentence about the vendor or a customer is an approved claim, word for word, with its id. No puffery words.' },
  { id: 'specific', name: '3. Specific to them', short: 'Specific', why: 'Uses at least two confirmed facts unique to this company.' },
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
  s.replace(/[’‘]/g, "'").replace(/[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]/g, ' ').replace(/^[-*•]\s+/, '').replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim().toLowerCase()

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

const NEGATION = /\b(no|not|never|without|none|neither|nor)\b|n['’]t\b/i
/** A currency written as a word after the amount ("77.8 billion Swiss francs"). */
const CURRENCY_AFTER = /^\s*(euros?|(?:US |American |Canadian |Australian )?dollars?|Swiss francs?|francs?|Danish kron(?:e|er)|Swedish kron(?:a|or)|Norwegian kron(?:e|er)|kron(?:a|e|er|or)|pounds?(?: sterling)?|sterling|Japanese yen|yen|yuan|renminbi|won|rupees?)\b/i
function currencyOfWord(w: string): string {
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
function yearContext(clause: string, raw: string): boolean {
  const at = clause.indexOf(raw)
  const before = clause.slice(0, at)
  const after = clause.slice(at + raw.length)
  if (/^\s*[\p{L}]/u.test(after) && !/^\s*(?:and|to|through|when|it|its|the|a|an)\b/i.test(after)) return false
  return /(?:\b(?:in|for|as of|by|during|since|from|to|fiscal|FY)|[(,])\s*$/i.test(before) || before.trim() === ''
}

const CURRENCY_OF: Record<string, string> = {
  '€': 'euro', EUR: 'euro', 'US$': 'United States dollar', $: 'United States dollar', USD: 'United States dollar',
  '£': 'pound sterling', DKK: 'Danish krone', CHF: 'Swiss franc', SEK: 'Swedish krona', NOK: 'Norwegian krone',
}
const SCALE: Record<string, number> = { trillion: 1e12, billion: 1e9, bn: 1e9, million: 1e6, mn: 1e6, m: 1e6, thousand: 1e3, k: 1e3 }

const NUM = /(?<![\w.-])(US\$|\$|€|£|DKK|CHF|SEK|NOK|EUR|USD)?\s?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?:\s?(%|percent|per cent|trillion|billion|million|thousand|bn|mn|m|k)\b|%)?/gi

interface NumTok {
  raw: string
  value: number
  digits: number
  currency?: string
  scale: number
  percent: boolean
}

function numbers(text: string): NumTok[] {
  const out: NumTok[] = []
  for (const m of text.matchAll(NUM)) {
    const digits = Number(m[2].replace(/,/g, ''))
    const unit = (m[3] ?? (m[0].trim().endsWith('%') ? '%' : '')).toLowerCase()
    const percent = unit === '%' || unit === 'percent' || unit === 'per cent'
    const scale = SCALE[unit] ?? 1
    out.push({ raw: m[0].trim(), value: digits * scale, digits, currency: m[1] ? CURRENCY_OF[m[1].toUpperCase()] ?? CURRENCY_OF[m[1]] : undefined, scale, percent })
  }
  return out
}

const near = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol * Math.abs(b)
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const wordRe = (w: string, flags = 'i') => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w)}(?![\\p{L}\\p{N}])`, flags + 'u')

/** Body text without headings, split into sentences. Decimals like 77.8 stay intact,
 *  and a citation written after the full stop ("... blocker. [N-05]") stays with its sentence. */
export function sentences(draft: string): string[] {
  const parts = draft
    .split('\n')
    .filter((l) => !l.trim().startsWith('#'))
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
const stripCites = (s: string) => s.replace(/[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]/g, ' ')
const stripChapters = (s: string) => s.replace(/\bchapters?\s+\d(?:\s*(?:,|and|or|to|through|&|-|–)\s*\d)*/gi, ' ')
// A question like "Can we meet?" asks for contact without making a vendor claim.
const isVendorSentence = (s: string) => {
  const withoutAsk = s.replace(/^(?:can|could|shall|should|would|will|may) we (?=(?:meet|talk|chat|call|connect|book|schedule|arrange|set up)\b)/i, '')
  return /\bNorthwind\b|\b(we|our|ours)\b|N-\d{2}/i.test(withoutAsk)
}
const citesIn = (s: string) => [...s.matchAll(CITE)].map((m) => m[0])

// A citation alone says nothing about the accuracy of the quoted wording.
export function approvedWording(sentence: string, pulled: readonly string[] = []) {
  const ids = [...new Set(citesIn(sentence))]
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
function fieldOf(clause: string, raw: string): Field | null {
  const at = clause.indexOf(raw)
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
/** Capitalised words that are not the first word of a sentence, list item or quoted phrase. */
function namesIn(sent: string): string[] {
  const toks = stripCites(sent).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').split(/\s+/).filter(Boolean)
  const out: string[] = []
  toks.forEach((tok, i) => {
    if (i === 0 || /[;("“]$/.test(toks[i - 1]) || /^["“(]/.test(tok)) return
    for (const part of tok.split(/[-–/]/)) {
      const w = part.match(/\p{L}[\p{L}\p{N}]*/u)?.[0]
      if (w && w.length > 1 && /^\p{Lu}/u.test(w)) out.push(w)
    }
  })
  return out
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
    .filter((l) => !l.trim().startsWith('#'))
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

/** Rule changes the visitor can make on the page. Empty rules give the recorded result. */
export interface Rules {
  /** Claim ids legal has pulled from the library. A draft that cites one fails check 2. */
  pulled?: readonly string[]
}

export function runChecks(c: Case, draft: string, rules: Rules = {}): CheckResult[] {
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
  const fail = (id: CheckId, problem: string, span?: string) => {
    res[id].problems.push(problem)
    if (span) res[id].spans.push(span)
  }
  const used = new Set<string>()

  // 1. Facts match, and the number half of 2. Claims from the library.
  if (!body.includes(s.name)) fail('facts', `company name "${s.name}" not written as confirmed`)
  for (const name of c.confusables) if (wordRe(name).test(body)) fail('facts', `names a different company: ${name}`, name)
  const countryText = body.replace(CURRENCY_WORDS, ' ')
  for (const [country, adjectives] of Object.entries(COUNTRIES)) {
    const hit = [country, ...adjectives].map((w) => countryText.match(wordRe(w, 'i')))?.find(Boolean)
    if (!hit) continue
    if (country === s.country) used.add('country')
    else fail('facts', `country not on the sheet: ${hit[0]}`, hit[0])
  }
  // A sentence that denies a confirmed fact ("has no operations in Germany") is not a use of it, it contradicts it.
  const sheetTerms = [s.country, ...(s.country ? (COUNTRIES[s.country] ?? []) : []), s.industry?.replace(/\s+industry$/i, '')].filter((x): x is string => !!x)
  for (const sent of sents) {
    if (NEGATION.test(sent) && sheetTerms.some((t) => wordRe(t).test(sent))) fail('facts', 'a sentence that denies a confirmed fact', sent)
  }
  // The size band label ("1,000 to 9,999 employees") is on the sheet the model sees.
  const bandNums = numbers(vendor.bands.find((b) => b.id === c.band)?.label ?? '').map((n) => n.value)
  const bandLabel = vendor.bands.find((b) => b.id === c.band)?.label
  for (const sent of sents) {
    const cites = citesIn(sent)
    const claimNums = cites.flatMap((id) => numbers(CLAIMS.get(id)?.text ?? '').map((n) => n.value))
    const vendorSent = isVendorSentence(sent)
    // Only the band's own range, written as on the sheet, exempts its numbers.
    const bandSent = bandLabel != null && sent.includes(bandLabel.replace(/\s+employees$/, ''))
    // A number is checked against the field its own clause names, so "founded in 2023"
    // must be the founded year and "revenue of 13,301" needs revenue on the sheet.
    for (const clause of stripChapters(stripCites(sent)).split(CLAUSE)) {
      for (const n of numbers(clause)) {
        if (claimNums.some((v) => v === n.digits || v === n.value)) continue
        if (bandSent && bandNums.includes(n.value)) continue
        const field = fieldOf(clause, n.raw)
        const plain = n.scale === 1 && !n.currency && !n.percent
        const empOk = s.employees && !n.currency && !n.percent && (n.scale === 1 || n.scale === 1e3) && near(n.value, s.employees.value)
        const revOk = s.revenue && !n.percent && n.scale >= 1e6 && near(n.value, s.revenue.value)
        const after = clause.slice(clause.indexOf(n.raw) + n.raw.length)
        const word = after.match(CURRENCY_AFTER)?.[1]
        const currency = n.currency ?? (word ? currencyOfWord(word) : undefined)
        const revCurrency = () => {
          if (currency && !sameCurrency(currency, s.revenue!.currency)) fail('facts', `revenue currency should be ${s.revenue!.currency}`, n.raw)
          else used.add('revenue')
        }
        // A year counts as a sheet year only where it reads as a year ("in 2023", "(2023)"), not as a count ("2023 employees").
        const isYear = (y?: number) => plain && y != null && n.value === y && yearContext(clause, n.raw)
        if (field === 'founded') {
          if (plain && n.value === s.founded) used.add('founded')
          else fail('facts', s.founded ? `${n.raw} is not the founded year (${s.founded})` : `${n.raw}: no founded year on the facts sheet`, n.raw)
        } else if (field === 'revenue') {
          if (!s.revenue) fail('facts', `${n.raw}: no revenue on the facts sheet`, n.raw)
          else if (revOk) revCurrency()
          else if (!isYear(s.revenue.year)) fail('facts', `${n.raw} does not match the revenue on the sheet`, n.raw)
        } else if (field === 'employees') {
          if (!s.employees) fail('facts', `${n.raw}: no employee count on the facts sheet`, n.raw)
          else if (empOk) used.add('employees')
          else if (!isYear(s.employees.year)) fail('facts', `${n.raw} does not match the employee count on the sheet`, n.raw)
        } else if (isYear(s.founded)) used.add('founded')
        else if (isYear(s.revenue?.year) || isYear(s.employees?.year)) continue
        else if (empOk) used.add('employees')
        else if (revOk) revCurrency()
        else if (vendorSent) fail('claims', `number not in a cited claim: ${n.raw}`, n.raw)
        else fail('facts', `number not on the facts sheet: ${n.raw}`, n.raw)
      }
    }
  }
  // Names mid-sentence (Xiaomi, Blackstone) must come from the sheet or the vendor file.
  // A name as the first word of a sentence is not checked: it can't be told from an ordinary word.
  const known = vocabulary(c)
  for (const sent of sents) {
    for (const name of namesIn(sent)) {
      if (!known.has(name.toLowerCase())) fail('facts', `name not on the facts sheet or in the vendor file: ${name}`, name)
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
      if (story && !cites.includes(story.id)) fail('claims', `${cust.name} named without its story ${story.id}`, cust.name)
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

  const out: CheckResult[] = [schemaCheck(draft)]
  for (const id of ['facts', 'claims', 'specific', 'meeting', 'peers', 'stage'] as CheckId[]) {
    const r = res[id]
    out.push({
      id,
      pass: !r.problems.length,
      detail: r.problems.length ? [...new Set(r.problems)].join('; ') : r.ok ?? 'pass',
      spans: [...new Set(r.spans)],
    })
  }
  return out
}

export const allPass = (r: CheckResult[]) =>
  r.length === CHECKS.length && CHECKS.every(({ id }) => r.some((result) => result.id === id && result.pass === true))
export const failedNames = (r: CheckResult[]) => r.filter((x) => !x.pass).map((x) => CHECKS.find((c) => c.id === x.id)!.name)
