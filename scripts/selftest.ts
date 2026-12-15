// Tests for the checks themselves: every fallback passes, and known-bad edits fail
// the check they should. Run: node scripts/selftest.ts
import { reviewCases, adversarialCases, reference } from './editor-cases.ts'
import { reviewInputs } from './review-inputs.ts'
import { invitations, scoreInvitations } from './invitations.ts'
import { checkProse } from './prose.ts'
import { positiveProof } from './positive-proof.ts'
import { nonContact } from './non-contact.ts'
import { reviewSentences } from './review-sentences.ts'
import { mutations, matrix } from './metamorphic.ts'
import { readFileSync, readdirSync } from 'node:fs'
import type { Case, CheckId, Run } from '../src/lib/types.ts'
import { ledger } from '../src/lib/ledger.ts'
import { compareAttempts, peerHeadline, testPeer } from '../src/lib/peers.ts'
import { estimate, stats } from '../src/lib/summary.ts'
import { BREAKS } from '../src/engine/breaks.ts'
import vendor from '../data/vendor.json' with { type:'json' }
import { allPass, render, runChecks } from '../src/lib/checks.ts'
import { fallback } from '../src/lib/fallback.ts'

const { cases } = JSON.parse(readFileSync('data/cases.json', 'utf8')) as { cases: Case[] }
let tests = 0
let failures = 0
const expect = (label: string, ok: boolean, info = '') => {
  tests++
  if (!ok) {
    failures++
    console.log(`FAIL ${label} ${info}`)
  }
}

for (const c of cases) {
  const r = runChecks(c, fallback(c))
  expect(`fallback passes for ${c.id}`, r.every((x) => x.pass), JSON.stringify(r.filter((x) => !x.pass)))
}

// Pulled claims (2026-12-13): the approved copy still passes with any mix of its claims pulled,
// and a draft citing a pulled claim fails check 2.
const STAGES = ['exploring', 'evaluating', 'deciding'] as const
for (const c of cases) {
  for (const pulled of [['N-05'], ['N-13'], ['N-05', 'N-13']]) {
    for (const stage of STAGES) {
      const cs = { ...c, reader: { ...c.reader, stage } }
      const r = runChecks(cs, fallback(cs, pulled), { pulled })
      expect(`fallback passes for ${c.id} at ${stage} with ${pulled.join('+')} pulled`, r.every((x) => x.pass), JSON.stringify(r.filter((x) => !x.pass)))
    }
  }
}

const siemens = cases.find((c) => c.id === 'siemens')!
const base = fallback(siemens)
const failsOnly = (label: string, draft: string, id: CheckId) => {
  const r = runChecks(siemens, draft)
  const failed = r.filter((x) => !x.pass).map((x) => x.id)
  expect(label, failed.includes(id), `failed=${failed.join(',')} ${JSON.stringify(r.filter((x) => !x.pass).map((x) => x.detail))}`)
}
failsOnly('meeting: quick call', base.replace('each one.', 'each one. Can we set up a quick call?'), 'meeting')
// The explicit invitation still needs a citation that matches the wording.
const consultation = runChecks(siemens, base.replace('each one.', 'each one. Book a free consultation with Northwind experts [N-05].'))
expect('a consultation also needs its approved claim', consultation.filter((r) => !r.pass).map((r) => r.id).join() === 'claims,meeting')
failsOnly('facts: changed revenue', base.replace('€77.8 billion', '€81.2 billion'), 'facts')
failsOnly('facts: wrong currency', base.replace('€77.8 billion', 'US$77.8 billion'), 'facts')
failsOnly('facts: other country', base.replace('based in Germany', 'based in France'), 'facts')

failsOnly('claims: no cite', base.replace(' [N-13]', ''), 'claims')
failsOnly('claims: unknown id', base.replace('[N-13]', '[N-99]'), 'claims')
failsOnly('claims: puffery', base.replace('each one.', 'each one. Northwind is the industry-leading choice [N-01].'), 'claims')
failsOnly('claims: number not in claim', base.replace('61%', '75%'), 'claims')
failsOnly('peers: wrong band', base.replace('each one.', 'each one. Larkspur Freight used Northwind’s readiness review to clean shipment data before building a routing model [N-16].'), 'peers')
failsOnly('stage: pricing word at exploring', base.replace('each one.', 'each one. Ask about pricing early.'), 'stage')
failsOnly('schema: missing heading', base.replace('## What to focus on', ''), 'schema')

const nestle = cases.find((c) => c.id === 'nestle')!
expect('accent dropped fails facts', !runChecks(nestle, fallback(nestle).replaceAll('Nestlé', 'Nestle')).find((x) => x.id === 'facts')!.pass)
const akamai = cases.find((c) => c.id === 'akamai')!
expect('competitor product claim fails', !runChecks(akamai, fallback(akamai).replace('each one.', 'each one. Northwind is audited for SOC 2 Type II every year [N-15].')).find((x) => x.id === 'claims')!.pass)
const good = base.replace('each one.', 'each one. Meridian Motors runs AI workloads across 3 Northwind regions [N-22].')
expect('peer in band passes', runChecks(siemens, good).every((x) => x.pass), JSON.stringify(runChecks(siemens, good).filter((x) => !x.pass)))

// Found in the first Claude run: a citation after the full stop, and a country adjective.
const after = base.replace('first blocker [N-05].', 'first blocker. [N-05]')
expect('citation after full stop passes', runChecks(siemens, after).every((x) => x.pass), JSON.stringify(runChecks(siemens, after).filter((x) => !x.pass)))
const delta = cases.find((c) => c.id === 'delta-electronics')!
const adj = fallback(delta).replace('Delta Electronics is based in Taiwan.', 'Delta Electronics is a Taiwanese company.')
expect('country adjective counts as the country', runChecks(delta, adj).every((x) => x.pass), JSON.stringify(runChecks(delta, adj).filter((x) => !x.pass)))
failsOnly('facts: other country adjective', base.replace('based in Germany', 'a French company'), 'facts')
const nestleChf = fallback(nestle).replace('CHF 89.5 billion', '89.5 billion Swiss francs')
expect('Swiss francs is not a country mention', runChecks(nestle, nestleChf).every((x) => x.pass), JSON.stringify(runChecks(nestle, nestleChf).filter((x) => !x.pass)))
const logi = cases.find((c) => c.id === 'logitech')!
expect('US$ is not a country mention', runChecks(logi, fallback(logi)).every((x) => x.pass))
expect('Atlassian sheet uses the country its description names', cases.find((c) => c.id === 'atlassian')!.sheet.country === 'Australia')

// Found in the second Claude run: the band label's numbers are on the sheet the model sees.
const aix = cases.find((c) => c.id === 'aixtron')!
const bandDraft = fallback(aix).replace('It had 1,029', 'It sits in the 1,000 to 9,999 employee band. It had 1,029')
expect('band label numbers pass', runChecks(aix, bandDraft).every((x) => x.pass), JSON.stringify(runChecks(aix, bandDraft).filter((x) => !x.pass)))

// Found in the open-weight pilot: puffery about the reader, a link, a claim repeated without its id.
failsOnly('claims: "a leading player"', base.replace('It was founded in 1847.', 'It was founded in 1847 and is a leading player in Germany.'), 'claims')
failsOnly('schema: link', base.replace('the business case.', 'the business case. [Click here to access Chapter 1](#).'), 'schema')
expect('"leading to" is not puffery', runChecks(siemens, base.replace('each one.', 'each one, leading to a shorter list.')).every((x) => x.pass))

// Review round 1 (2026-12-12): the reviewers' repros. Each failed before the fix.
failsOnly('claims: a valid id on a made-up claim', base.replace("Across Northwind's customers, the most common first use case is document search and summarisation [N-13].", 'Northwind replaces every employee with robots [N-13].'), 'claims')
failsOnly('claims: words added to a cited claim', base.replace('summarisation [N-13].', 'summarisation [N-13], so start there.'), 'claims')
failsOnly('facts: founded year that is really the revenue year', base.replace('It was founded in 1847.', 'It was founded in 2023.'), 'facts')
const atl = cases.find((c) => c.id === 'atlassian')!
expect('facts: revenue that is not on the sheet', !runChecks(atl, fallback(atl).replace('each one.', 'each one. Atlassian reported revenue of 13,301.')).find((x) => x.id === 'facts')!.pass)
expect('facts: employee count right where it belongs', runChecks(atl, fallback(atl)).every((x) => x.pass))
const leica = cases.find((c) => c.id === 'leica')!
expect('facts: names not on the sheet', !runChecks(leica, fallback(leica).replace('each one.', 'each one. Leica Camera also makes smartphones with Xiaomi and is owned by Blackstone.')).find((x) => x.id === 'facts')!.pass)
const quick = runChecks(siemens, base.replace('each one.', 'each one. Can we set up a quick call?')).find((x) => x.id === 'meeting')!
expect('meeting: one phrase is one hit', quick.spans.length === 1 && !quick.detail.includes(';'), quick.detail)
const rendered = base.replace(/In Northwind's 2026 customer survey.*?\[N-05\]\./, '{{N-05}}')
expect('render puts back the approved claim', runChecks(siemens, render(rendered)).every((x) => x.pass) && render(rendered) === base, render(rendered))
failsOnly('facts: a field label with a colon still binds', base.replace('It was founded in 1847.', 'Founded: 2023.'), 'facts')
expect('founded, revenue and employees in one sentence pass', runChecks(siemens, base.replace('It was founded in 1847.', 'Siemens, founded in 1847, reported revenue of €77.8 billion in 2023.')).every((x) => x.pass))

// Review 2026-12-13: a made-up plan about the reader's company shipped green.
failsOnly('facts: a made-up plan', base.replace('each one.', 'each one. Siemens plans to leave its main business.'), 'facts')
failsOnly('facts: a made-up company announcement', base.replace('each one.', 'each one. Siemens announced a merger with a rival.'), 'facts')
expect('a made-up past fact in plain words still passes (known limit)', runChecks(siemens, base.replace('each one.', 'each one. Siemens left its main business last year.')).every((x) => x.pass))

// Codex read 2026-12-13: each repro passed before its fix.
failsOnly('facts: a year written as a headcount', base.replace('320,000 employees in 2023', '2023 employees'), 'facts')
failsOnly('facts: a year written as revenue', base.replace('revenue of €77.8 billion in 2023', 'revenue of 2023'), 'facts')
failsOnly('facts: wrong currency as a word', base.replace('€77.8 billion', '77.8 billion Japanese yen'), 'facts')
expect('right currency as a word passes', runChecks(siemens, base.replace('€77.8 billion', '77.8 billion euros')).every((x) => x.pass))
const unclear = ledger(siemens, base.replace('320,000 employees in 2023', '100,000 employees in the workforce band'))
expect(
  'unknown band wording is unverified',
  unclear.lines.some(line => line.sentence.includes('workforce band') && line.unverified && !line.values.length && !line.flags.size),
)
for (const phrase of [
  'Please attend a meeting with the team.',
  'Email me to discuss your project.',
  'Ping me.',
  'Happy to set up a quick call.',
  'Could you book a meeting?',
  'Please schedule a video call for tomorrow afternoon.',
  'Interested in a walkthrough?',
  'A quick call this week?',
  'Time for a demo?',
  'Book a call with an engineer.',
  'When would be a good time for a quick chat?',
  'Any interest in a quick video call?',
]) {
  const review = ledger(siemens, base + '\n' + phrase)
  expect(phrase, allPass(review.checks) && review.lines.at(-1)!.unverified)
}
failsOnly('facts: a name after a colon', base.replace('each one.', 'each one. Siemens works with: Xiaomi.'), 'facts')
failsOnly('facts: a lowercase country', base.replace('each one.', 'each one. Siemens is based in france.'), 'facts')
failsOnly('facts: denying a confirmed fact', base.replace('Siemens is based in Germany.', 'Siemens has no operations in Germany and does not work in electrical engineering.'), 'facts')

const pulledRes = runChecks(siemens, base, { pulled: ['N-05'] }).find((x) => x.id === 'claims')!
expect('pulled claim fails check 2', !pulledRes.pass && pulledRes.detail.includes('N-05 was pulled'), pulledRes.detail)
expect('pulling an uncited claim changes nothing', runChecks(siemens, base, { pulled: ['N-22'] }).every((x) => x.pass))

// The book must show a real removal and a surviving example, not an invented swap.
const recorded: Run = JSON.parse(readFileSync('data/runs/opus/nestle.r1.json', 'utf8'))
const comparison = compareAttempts(nestle, recorded)
expect('removed customer was rejected for size', comparison?.removed.name === 'Calder Instruments')
expect('retained example existed in both drafts', comparison?.retained.name === 'Oakridge Energy Group')
expect('staff ratio is 36 to 1', !!comparison && comparison.reader.employees === comparison.removed.employees * 36)
expect('gap comes from the two headcounts', comparison?.difference === 262500)
expect('the headline distinguishes the gap from the headcount', peerHeadline(270000,7500,false)==='262,500 fewer employees.')
expect('the retry names the actual workforce',peerHeadline(270000,210000,true)==='210,000 employees.')
expect('a larger company reverses the comparison',peerHeadline(100,150,false)==='50 more employees.')
expect('no retry evidence means no comparison', compareAttempts(nestle,{...recorded, attempts:recorded.attempts.slice(0,1)}) === null)
expect('wrong reader cannot borrow this finding', compareAttempts(siemens, recorded) === null)
for(const peer of vendor.customers) {
  expect(peer.name + ' matches both bands or fails', testPeer(nestle, peer)?.match === (peer.band === nestle.band))
  expect('no comparison without size',testPeer(delta, peer)?.match === false)
}
expect('empty results never pass', !allPass([]))
expect('missing rule never passes', !allPass(recorded.shownChecks.slice(1)))
expect('duplicate rule cannot cover a missing one', !allPass([...recorded.shownChecks.slice(1),recorded.shownChecks[1]]))

const invite = runChecks(siemens, base+'\nCan we meet tomorrow?').filter(ch=>!ch.pass)
expect('one meeting request receives one explanation',invite.length===1&&invite[0].id==='meeting'&&invite[0].spans.join('|')==='Can we meet tomorrow')
failsOnly('vendor in an invitation still needs evidence',base+'\nCan we meet to talk about Northwind?', 'claims')
for (const phrase of ['Can we meet?', 'Let’s meet.', 'Join me for a meeting.', 'Let’s schedule time to talk.']) {
  failsOnly('typed request: ' + phrase, base + '\n' + phrase, 'meeting')
}
for(const c of cases) {
  const edited = BREAKS[1].apply(fallback(c),c)
  expect('revenue edit is rejected even without a reported figure '+c.id,runChecks(c,edited).some(ch=>ch.id==='facts'&&!ch.pass))
}
const kinds = ['meeting', 'facts', 'claims', 'facts', 'facts']
for (const [i, action] of BREAKS.entries()) {
  const draft = action.apply(recorded.shown, nestle)
  const checks = runChecks(nestle, draft)
  expect(
    action.label,
    kinds[i]
      ? checks.some((ch) => ch.id === kinds[i] && !ch.pass)
      : allPass(checks) &&
          ledger(nestle, draft).lines.some((l) => l.sentence.includes('left its main business') && l.backing === 'prose'),
  )
}
const approved = ledger(nestle, recorded.shown).lines.find((l) => l.sentence.includes('[N-05]'))!
expect('exact wording matches', approved.backing === 'claim')
for (const bad of [
  approved.sentence.replace('61%', '96%'),
  approved.sentence.replace('N-05', 'N-99'),
  'A made-up line [N-05].',
]) {
  expect('a citation alone cannot give a line approval', ledger(nestle, bad).lines[0].backing !== 'claim')
}
const withdrawn = { pulled: ['N-05'] }
expect(
  'withdrawn wording is no longer approved',
  ledger(nestle, recorded.shown, withdrawn).lines.some((l) => l.sentence === approved.sentence && l.backing === 'rejected'),
)
expect(
  'wrong field in a sentence is flagged',
  ledger(siemens, base.replace('founded in 1847', 'founded in 2023')).lines.some((l) => l.backing === 'rejected'),
)
const single = stats([{ ...recorded, totalCostUsd: 0.0481945 }])
expect('reader estimate scales before rounding', estimate(single, 10000) === '$482')
expect('no saved output produces no estimate', estimate(stats([]), 1000) === 'Unavailable')
expect('missing checks count against the safety bar', stats([{ ...recorded, shownChecks: [] }]).failedShown === 1)

// Each edit has a specified outcome and a count independent of the checker.
for (const trial of [...reviewCases, ...adversarialCases]) {
  const company = cases.find((c) => c.id === trial.id)!
  const reader = reviewCases.includes(trial) ? { ...company.reader, stage: 'deciding' as const } : company.reader
  const { checks, lines, unverified } = ledger({ ...company, reader }, trial.draft)
  const failed = checks.filter((c) => !c.pass)
  const actual = failed.map((c) => c.id).join(',')
  const target = trial.line && lines.find((line) => line.sentence === trial.line)
  const correctLine =
    !trial.line ||
    (target &&
      target.backing === (trial.fails.join() === 'peers' ? 'restricted' : trial.fails.length ? 'rejected' : 'prose'))
  expect(
    trial.input,
    !!correctLine && actual === trial.fails.join(',') && unverified === trial.unverified,
    JSON.stringify({ actual, unverified, failed, target }),
  )
}
const clean = ledger(nestle, reference)
function matchedValues(line: (typeof clean.lines)[number]) {
  return line.values.map((v) => v.field + ' · ' + line.sentence.slice(v.start, v.end))
}
expect(
  'field matches are shown separately from prose',
  clean.lines[0].unverified &&
    matchedValues(clean.lines[0]).join('|') ===
      'company · Nestlé|industry · food industry|country · Switzerland|founded · 1866|employees · 270,000|employee year · 2023|revenue · CHF 89.5 billion|revenue year · 2025',
)
expect(
  'only complete claims clear the prose warning',
  clean.lines.map((l) => l.backing).join() === 'prose,claim,claim,claim,claim,prose,prose',
)
const reusedYear = ledger(nestle, reference + '\nNestlé reported revenue of 2023.')
expect(
  'a wrong revenue figure does not flag the same digits in a valid employee year',
  reusedYear.lines[0].backing === 'prose' && reusedYear.lines.at(-1)?.backing === 'rejected',
)
const editedAmount = ledger(nestle, reference.replace('89.5', '89.9')).lines[0]
expect(
  'only matching fields are listed',
  matchedValues(editedAmount).includes('country · Switzerland') &&
    !matchedValues(editedAmount).some((value) => value.includes('89.9')),
)
const priority = ledger(nestle, 'Training internal teams ends every dispute.').lines[0]
expect(
  'a reader answer in unrelated prose has no underline',
  priority.unverified && !priority.values.length,
)
const rounded = { ...nestle, sheet: { ...nestle.sheet, employees: { value: 270499, year: 2023 } } }
for (const [amount, matches] of [
  ['270,000', false],
  ['about 270,000', true],
  ['270k', true],
  ['270.0k', false],
  ['270,499', true],
  ['roughly 271,000', true],
] as const) {
  expect('employee precision ' + amount, allPass(runChecks(rounded, reference.replace('270,000', amount))) === matches)
}

const qwenDir = 'data/earlier/qwen/'
const accepted: Run[] = readdirSync(qwenDir)
  .filter((f) => f.endsWith('.r1.json'))
  .map((f) => JSON.parse(readFileSync(qwenDir + f, 'utf8')))
  .filter((r) => r.outcome !== 'fallback')
const held = accepted.filter(
  (r) =>
    !allPass(
      runChecks(
        cases.find((c) => c.id === r.caseId)!,
        r.shown,
      ),
    ),
)
expect(
  'earlier Qwen grades stay distinct from current rules',
  accepted.length === 32 &&
    held
      .map((r) => r.caseId)
      .sort()
      .join() === 'accenture,bosch,leica',
)
const air = cases.find((c) => c.id === 'lufthansa-early')!
const airDraft = ledger(air, accepted.find((r) => r.caseId === air.id)!.shown)
for (const verb of ['Explore', 'Evaluate']) {
  expect(
    verb + ' is not a name',
    allPass(airDraft.checks) && airDraft.lines.some((l) => l.sentence.includes(verb) && l.backing === 'prose'),
  )
}
const additional = reviewInputs(cases)
for (const { n, c, draft, fails, count } of additional) {
  const result = ledger(c, draft)
  const actual = result.checks.filter((ch) => !ch.pass).map((ch) => ch.id)
  expect(
    n + ' verdict and prose',
    actual.join() === fails.join() && result.unverified === count,
    actual.join() + ' and ' + result.unverified,
  )
}
for (const [input, fields, factsFail = false] of [
  ['Nestlé has 270,000 customers.', ''],
  ['Nestlé reported CHF 89.5 billion (2024).', ''],
  ['Nestlé has 1866 years of history.', ''],
  ['Nestlé has 160 years of history.', ''],
  ['Nestlé, Germany.', ''],
  ['Nestlé is in Switzerland with 270,000 employees and helps Acme.', ''],
  ["Nestlé compared Acme's 270,000 employees with its own team.", ''],
  ['Acme revenue was CHF 89.5 billion (2025).', ''],
  ['Nestlé revenue was CHF 89.5 billion (2025).', 'company,revenue,revenue year'],
  ['Nestlé has revenue of about CHF 90 billion (2025).', ''],
  ['Nestlé has revenue of nearly CHF 90 billion (2025).', ''],
  ['Nestlé has over 270,000 employees.', 'company', true],
  ['Calder Instruments has 7,500 employees.', 'mock peer,peer employees'],
  ['Calder Instruments has 270,000 employees.', 'mock peer', true],
  ['In Switzerland, use data from Germany only after confirming access.', ''],
  ['Zorblax is a customer of Nestlé in Switzerland.', ''],
  ['Nestlé is based in Switzerland and Acme revenue was CHF 89.5 billion (2025).', ''],
  ['Nestlé won a prize in Germany.', ''],
  ['Nestlé is training employees in Germany.', ''],
  ['Nestlé says that Acme has 270,000 employees.', ''],
  ['Nestlé and Acme are based in Germany.', ''],
  ['Nestlé is based in Switzerland but Acme is based in Germany.', ''],
  ['Nestlé has 270,000 employees and Calder Instruments has 7,500 employees.', ''],
  ['Nestlé noted the revenue of Acme was CHF 89.5 billion.', ''],
  ['Nestlé is based in Switzerland. It is based in Germany.', '', true],
  ['Nestlé is based in Switzerland. It will launch a new product.', '', true],
  ['Nestlé earned an award in Switzerland.', ''],
  ['Nestlé has revenue of CHF 89.5 billion. It was CHF 89.5 billion for Apple.', ''],
  ['Nestlé is based in Switzerland. Acme has 270,000 employees.', ''],
  ['Nestlé is based in Switzerland. It has 270,000 employees.', 'employees'],
  ['Nestlé was founded in 1866. Acme is based in Switzerland. It has 270,000 employees.', ''],
  ['Nestlé is based in Switzerland. It has 7,500 employees.', '', true],
] as const) {
  const line = ledger(nestle, input).lines.at(-1)!
  const actual = line.values.map((v) => v.field).join()
  expect(
    'matched fields in ' + input,
    line.unverified && actual === fields && line.flags.has('facts') === factsFail,
    actual,
  )
}
for (const advice of ['The meeting notes show...', 'Call volume fell...', 'Book the training room.']) {
  const draft = reference.replace('## Where to start', advice + '\n## Where to start')
  const result = ledger(nestle, draft)
  expect(advice, allPass(result.checks) && result.lines.some((l) => l.sentence === advice && l.unverified))
}
for (const invitation of [
  'Can we meet next Tuesday to talk about your AI plan?',
  'Can we meet tomorrow to discuss pricing?',
  'Want to hop on a call?',
  'Reach out to us.',
  'Can we meet on a call?',
  'Can we meet in two weeks at ten by phone?',
  'Can we call tomorrow?',
  'Can we meet you on Thursday?',
  'May I speak to you?',
  'Let’s connect with your team.',
  'Let us catch up.',
  'Please sync with our specialist.',
  'Can we hop on a quick call?',
]) {
  const draft = reference.replace('## Where to start', invitation + '\n## Where to start')
  const hits = ledger(nestle, draft).checks.filter((x) => !x.pass)
  expect(invitation, hits.length === 1 && hits[0].id === 'meeting')
}
reviewSentences(nestle, expect)
checkProse(nestle, expect)
positiveProof(nestle, expect)
const beforeGenerated = tests
nonContact(cases, expect)
mutations(cases, expect)
console.log(tests - beforeGenerated + ' assertions in the generated suites')
expect('separate invitation set', new Set(invitations).size >= 40 && invitations.every((ask) => !matrix.includes(ask)))
const misses = scoreInvitations(nestle)
// Keep the 50 human-labelled invitations in the denominator. Require each
// supported construction individually instead of trading one miss for another.
const unsupported = [
  2, 5, 7, 8, 9, 11, 12, 15, 17, 18, 19, 20, 21, 22, 26, 27, 29, 30, 31, 32, 33, 34, 40, 42, 43, 44, 47,
]
for (const [i, input] of invitations.entries())
  expect('invitation ' + (i + 1) + ' ' + input, misses.includes(input) === unsupported.includes(i + 1))
for (const ask of misses) {
  const result = ledger(nestle, reference.replace('## Where to start', ask + '\n## Where to start'))
  expect(
    'misses remain unverified: ' + ask,
    result.lines.some((l) => l.sentence === ask && l.unverified && !l.values.length),
  )
}
console.log(
  '129 new review cases, ' +
    (additional.length + reviewCases.length) +
    ' previous review cases, ' +
    adversarialCases.length +
    ' additional adversarial cases',
)
console.log(failures ? `${failures} failures` : tests + ' self-tests passed')
process.exit(failures ? 1 : 0)
