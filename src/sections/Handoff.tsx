import { useState } from 'react'
import { BookOpen, FileCheck, RefreshCw, Eye } from 'lucide-react'
import { AMD, TABLET, REPO, External } from '../ui.tsx'
import research from '../../data/watchtower.json'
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
        <h3>How the e-book checks a draft</h3>
        <p>
          The buyer confirms company facts. Intercept’s AMD e-book runs six automated checks. After two failed retries, the reader
          gets approved copy.
        </p>
        <p>
          Intercept doesn’t name the model, list the rules or report a fallback rate. I wrote my own {CHECKS.length - 1} checks in
          TypeScript.
        </p>
        <External href={research.url}>Why buyers skip vendor content</External>
      </>
    ),
  },
  {
    title: 'Rerun',
    icon: RefreshCw,
    content: (
      <>
        <h3>After a prompt change</h3>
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
          Model runs require a signed-in Claude Code CLI. Compare all {cases.length} cases. The tests also flag changes to the
          opening story.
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
        <p>Try “Invent a past event” in the editor. A made-up fact in plain words can slip through.</p>
        <ul>
          <li>An unfamiliar name at the start of a sentence.</li>
          <li>A customer story that names neither party.</li>
          <li>Copied instructions, bad advice or the wrong tone.</li>
        </ul>
        <p>
          Watch daily fallback rates. Above {bar('fallback').target * 100}%, inspect rejected drafts and rerun the cases. Sample
          accepted pages for tone too.
        </p>
        <a href="#break">Try it in Break it</a>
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
        Intercept’s original AMD case study
      </External>
    </section>
  )
}
