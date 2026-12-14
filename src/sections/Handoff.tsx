import { useState } from 'react'
import { BookOpen, FileCheck, RefreshCw, Eye } from 'lucide-react'
import { AMD, TABLET, REPO, External } from '../ui.tsx'
import amd from '../../data/amd.json'
import { CHECKS } from '../lib/checks.ts'
import { MODELS, runs, cases } from '../data.ts'
import { bar } from '../stats.ts'

const commands = MODELS.flatMap(({ key }) => [
  'node scripts/run.ts --model ' + key,
  'node scripts/run.ts --model ' + key + ' --rep 2 --cases ' + runs[key].r2.map((r) => r.caseId).join(','),
])
const topics = [
  {
    title: 'Design',
    icon: FileCheck,
    content: (
      <>
        <h3>AMD’s e-book</h3>
        <p>
          Buyers confirm facts. Each snapshot runs through {CHECKS.length - 1} automated checks. Two failed retries trigger approved copy.
        </p>
        <p>
          Intercept reports a {amd.medianSeconds}-second production median, {amd.tests} regression tests and {amd.companies}{' '}
          benchmark companies.
        </p>
        <p>Intercept omits the model, rules and fallback rate. My checks use TypeScript.</p>
      </>
    ),
  },
  {
    title: 'Rerun',
    icon: RefreshCw,
    content: (
      <>
        <h3>After a prompt change · Bash</h3>
        <p>Bump PROMPT_VERSION in src/lib/prompt.ts. Archive the old runs first because the runner skips saved cases.</p>
        <pre>
          {[
            'npm ci',
            'node scripts/selftest.ts',
            'mv data/runs "baseline-$(date +%s)"',
            ...commands,
            'node scripts/recheck.ts',
            'node scripts/summary.ts',
            'npm test',
            'npm run build',
          ].join('\n')}
        </pre>
        <p>
          Model runs require a signed-in Claude Code CLI. Compare all {cases.length} cases. The tests also flag changes to
          the opening story.
        </p>
        <External href={REPO + '/actions/workflows/ci.yml'}>Continuous checks</External>
      </>
    ),
  },
  {
    title: 'Limits',
    icon: Eye,
    content: (
      <>
        <h3>What the checks still miss</h3>
        <p>A made-up fact in plain words can slip through. Try “Invent a past event”.</p>
        <ul>
          <li>Unfamiliar names anywhere in a sentence.</li>
          <li>Unusual meeting requests or those in other languages can slip through as unverified prose. Read them too.</li>
          <li>A customer story that names neither party.</li>
          <li>Copied instructions, bad advice or the wrong tone.</li>
        </ul>
        <p>
          Watch daily fallback rates. Above {bar('fallback').target * 100}%, inspect rejected drafts and rerun the cases.
          Sample accepted pages for tone too.
        </p>
        <a href="#break">Back to the editor</a>
      </>
    ),
  },
]

export function Handoff() {
  const [index, setIndex] = useState(0)
  return (
    <section id="handoff" className="panel section handoff">
      <div>
        <p className="kicker">
          <BookOpen /> Field notes
        </p>
        <h2>Handoff</h2>
        <div className="segment">
          {topics.map(({ title, icon: Icon }, i) => (
            <button key={title} aria-pressed={index === i} onClick={() => setIndex(i)}>
              <Icon size={16} />
              {title}
            </button>
          ))}
        </div>
        <div className="page-note" key={index}>
          {topics[index].content}
        </div>
      </div>
      <External href={AMD} className="tablet">
        <img src={TABLET} loading="lazy" alt="AMD Enterprise AI Readiness Snapshot written for Intercept" />
        Intercept’s AMD case study
      </External>
    </section>
  )
}
