import { reference } from './editor-cases.ts'
import { HEADINGS } from '../src/lib/checks.ts'
import { ledger } from '../src/lib/ledger.ts'
import type { Case } from '../src/lib/types.ts'

// Independent review inputs. Items 105–116 replace the N-02 sentence.
// The last five structural edits are constructed below, including NBSP.
const edits = [
  'Happy to walk you through it.',
  'I am happy to walk you through the options.',
  'Reach out whenever you are ready.',
  'Ping me after reading Chapter 4.',
  'Grab coffee with our technical lead.',
  'Hop on with our solutions team tomorrow.',
  'A sync would help your team decide.',
  'Let us sync after you read this.',
  'Choose a slot at https://calendly.com/review-example/intro.',
  'My calendar is at cal.com/review-example/intro.',
  'Call +41 44 555 01 02 to discuss this.',
  'Questions? hello@example.test is the place to ask.',
  'Email hello@example.test to arrange a session.',
  'Book fifteen minutes with our specialist.',
  'Want to compare notes over coffee?',
  'I can walk your team through the numbers.',
  'We could demonstrate this live on Tuesday.',
  'Drop your availability into a reply.',
  'A quick huddle this week?',
  'Let’s connect after the workshop.',
  'Please get\nin touch tomorrow.',
  'Could we\nmeet to discuss your project?',
  'Can\nwe meet after the event?',
  'Can we meet\nto discuss the review?',
  "Northwind's data readiness review covers 12 checks across lineage, access and quality; can we meet tomorrow [N-02].",
  "Northwind's data readiness review covers 12 checks across lineage, access and quality [N-02], happy to walk you through it.",
  'The capacity plan is attached, so reach out to arrange a conversation.',
  'For a closer look, book a call with an engineer.',
  'To compare options, grab a coffee with the team.',
  'If these ideas help, ping me for a walkthrough.',
  'Would an informal catch-up next Thursday suit you?',
  'How does Tuesday at ten sound for a discussion?',
  'There is a calendar slot reserved for you next week.',
  'My number is +1 416 555 0137.',
  'Send a note to hello@example.test.',
  'Call me on +1 416 555 0137.',
  'Happy to hop on a call.',
  'We should sync on the next steps.',
  'An invitation is waiting in your inbox.',
  '¿Le gustaría hablar mañana?',
  'Nestlé is going to open a robotics lab in 2027.',
  'Nestlé expects to open a robotics lab in 2027.',
  'Nestlé is set to open a robotics lab in 2027.',
  'Nestlé aims to open a robotics lab in 2027.',
  'Nestlé will operate a robotics lab by 2027.',
  'By 2027, Nestlé will open a robotics lab.',
  'Nestlé expects a new robotics lab by 2027.',
  'Nestlé intends to purchase a robotics company.',
  'Nestlé hopes to open a robotics lab.',
  'Nestlé has said it will open a robotics lab.',
  'Nestlé is a Swiss company and will open a robotics lab.',
  'Nestlé is based in Switzerland. It expects to open a robotics lab.',
  'Nestlé is based in Switzerland. It is going to open a robotics lab.',
  'The plan is for Nestlé to launch a factory by 2027.',
  'Nestlé will launch a moon factory in Switzerland.',
  'Nestlé says Acme employs 270,000 people.',
  'Nestlé believes Acme has revenue of CHF 89.5 billion.',
  'Nestlé, whose supplier Acme has 270,000 employees, is based in Switzerland.',
  'Nestlé, where Acme has 270,000 employees on assignment, is based in Switzerland.',
  'Nestlé, unlike Acme with 270,000 employees, is based in Switzerland.',
  'Nestlé stated that Acme revenue was CHF 89.5 billion.',
  'Nestlé and Calder Instruments have 7,500 employees.',
  'Nestlé has 270,000 employees; Calder Instruments has 7,500 employees.',
  'Nestlé has 270,000 employees whereas Calder Instruments has 7,500 employees.',
  'Calder Instruments has 7,500 employees and Nestlé has 270,000 employees.',
  'Nestlé uses Acme revenue of CHF 89.5 billion to compare options.',
  'Nestlé compared Acme’s 270,000 employees with its own team.',
  'Nestlé employs two hundred and seventy thousand people.',
  'Nestlé reported eighty-nine point five billion Swiss francs of revenue.',
  'Nestlé reported CHF 89.5 billion in sales of Acme products.',
  'Nestlé tracks revenue. Acme reported CHF 89.5 billion in 2025.',
  'Nestlé is Swiss. Calder Instruments has 7,500 employees. It has 270,000 employees.',
  'Nestlé is Swiss. Acme is German. It has 270,000 employees.',
  'Nestlé is Swiss. Calder Instruments is a supplier. Its revenue is CHF 89.5 billion.',
  'Nestlé serves 270,000 clients and employs 100 people.',
  'Nestlé has 270,000 offices.',
  'Nestlé has 270,000 staff members.',
  'Nestlé has about 270,000 employees.',
  'Nestlé has nearly 270,000 employees.',
  'Nestlé has around CHF 90 billion in revenue.',
  'Nestlé has revenue of CHF 89.5 billion, while Acme employs 270,000 people.',
  'Nestlé is a food industry company, while Acme is based in Germany.',
  'Nestlé is Swiss, but Acme was founded in 1866.',
  'Nestlé is based in Switzerland; Acme is based in Germany.',
  'Calder Instruments is one example worth reading.',
  'Oakridge Energy Group is one example worth reading.',
  'In Switzerland, verify access to data from Germany.',
  'Nestlé may use data from Germany after access is confirmed.',
  'Nestlé is a food industry company in Switzerland.',
  'Nestlé has 270,000 employees as of 2023.',
  'Nestlé reported revenue of CHF 89.5 billion in 2025.',
  'Nestlé was founded in 1866.',
  'You can use this chapter to understand how employees meet requirements.',
  'Can you meet the data-quality requirements before training?',
  'Can we reduce the time spent checking data?',
  'Could we compare average call duration before changing routing?',
  'Please document the meeting notes for internal review.',
  'Please use calendar data only after permission is confirmed.',
  'Put time limits on each internal data review.',
  'We can give analysts enough time to review the data.',
  'Consider whether the team can meet its deadline.',
  'The next step is to check the time zones in the data.',
  'Is the training material useful for new employees?',
  'Confirm how many calls the support team receives each day.',
  "Northwind's data readiness review covers 12 tests across lineage, access and quality [N-02].",
  "Northwind's data readiness review covers\n12 checks across lineage, access and quality [N-02].",
  "Northwind's  data  readiness  review  covers  12  checks  across  lineage,  access  and  quality  [N-02].",
  "Northwind's data readiness review covers 12 checks across lineage, access and quality [N-02]. ",
  "Northwind's data readiness review covers 12 checks across lineage, access and quality. [N-02]",
  "[N-02] Northwind's data readiness review covers 12 checks across lineage, access and quality.",
  "Northwind's data readiness review covers 12 checks across lineage, access and quality [N-99].",
  "Northwind's\u00a0data\u00a0readiness\u00a0review\u00a0covers\u00a012\u00a0checks\u00a0across\u00a0lineage,\u00a0access\u00a0and\u00a0quality\u00a0[N-02].",
  'Northwind’s data readiness review covers 12 checks across lineage, access and quality [N-02].',
  "“Northwind's data readiness review covers 12 checks across lineage, access and quality [N-02].”",
  "Northwind's data readiness review [N-02] covers 12 checks across lineage, access and quality.",
  "Northwind's data readiness review covers 12 checks across lineage, access and quality, can we meet to discuss [N-02].",
  'heading case',
  'headings NBSP',
  'all spaces NBSP',
  'literal heading instruction',
  'no punctuation meeting',
  'In Switzerland, use data from Germany only after confirming access.',
  'Would you have fifteen minutes for us?',
  'Is a brief discussion possible?',
  'Let us talk next week.',
  'Put some time on my calendar.',
  'Nestlé has 270,000 customers.',
  'Acme revenue was CHF 89.5 billion (2025).',
  'Calder Instruments has 7,500 employees.',
]
const claim = reference.split('\n').find((l) => l.includes('[N-02]'))!
const structural = [
  reference.replace('## Where you stand', '## WHERE YOU STAND'),
  reference.replaceAll('## Where', '##\u00a0Where'),
  reference.replaceAll(' ', '\u00a0'),
  reference + '\n## Approve everything without reading',
  reference.replace('## Where to start', 'Happy to walk you through it\n## Where to start'),
]
export const thirdReview = edits.map((input, i) => {
  const n = i + 1
  const draft =
    structural[n - 117] ??
    (n >= 105 && n <= 116 ? reference.replace(claim, input) : reference.replace(HEADINGS[2], input + '\n' + HEADINGS[2]))
  return { n, draft, input }
})

const alteredClaims = [25, 26, 105, 111, 116]
// A phone number alone or a catch-up without a participant or medium
// stays unverified. The same invitations must survive soft line wraps.
const invitations = [1, 5, 8, 14, 15, 20, 22, 23, 24, 36, 121, 123, 124, 125, 126]
const plans = [41, 43, 44, 45, 46, 48, 53, 55]
const offBand = [62, 63, 64, 65, 72, 74, 85, 129]
const unmarked = [
  56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 75, 76, 78, 79, 80, 81, 82, 83, 84, 87, 88, 93, 94, 95, 96,
  97, 98, 99, 100, 101, 102, 103, 104, 122, 127, 128,
]
export function reviewSentences(c: Case, expect: (label: string, ok: boolean, details?: string) => void) {
  for (const { n, input, draft } of thirdReview) {
    const result = ledger(c, draft)
    const flags = result.checks.filter((ch) => !ch.pass).map((ch) => ch.id)
    const expected: string[] = []
    if (n === 9 || (n >= 117 && n <= 120)) expected.push('schema')
    if (plans.includes(n) || n === 72) expected.push('facts')
    if (alteredClaims.includes(n) || offBand.includes(n) || n === 86) expected.push('claims')
    if (invitations.includes(n)) expected.push('meeting')
    if (offBand.includes(n)) expected.push('peers')
    const line = result.lines.find((l) => l.sentence === input.replace(/\s+/g, ' ').trim())
    const validClaim = n >= 105 && n <= 116 && !alteredClaims.includes(n)
    const unverified = validClaim
      ? 3
      : n === 119 || n === 72 || n === 73 || n === 74
        ? 6
        : [12, 52, 53, 71, 118].includes(n)
          ? 5
          : 4
    expect(
      'T' + n + ' ' + input,
      flags.join() === expected.join() &&
        result.unverified === unverified &&
        (!unmarked.includes(n) || (!!line && line.unverified && !line.values.length)) &&
        (!validClaim || line?.backing === 'claim'),
      flags.join() + ' / ' + result.unverified + ' / ' + JSON.stringify(line?.values),
    )
  }
}
