import { CHECKS } from '../lib/checks.ts'
import { PROMPT_VERSION } from '../lib/prompt.ts'
import { MODELS, runs } from '../data.ts'
import { pct } from '../ui.tsx'
import { fails, pick, S } from '../stats.ts'

const checkName = (id: string) => CHECKS.find((c) => c.id === id)!.name

export function Handoff() {
  const hosted = MODELS.find((m) => m.key === pick)!
  const rerun = MODELS.filter((m) => runs[m.key].r2.length)
    .map((m) => `node scripts/run.ts --model ${m.key} --rep 2 --cases ${runs[m.key].r2.map((r) => r.caseId).join(',')}`)
    .join('\n')
  return (
    <div className="doc">
      <p className="muted small">
        Written so someone else could run this after I leave. Version: {PROMPT_VERSION}. Source files named here are in{' '}
        <a href="https://github.com/PohTeyToe/intercept-demo" target="_blank" rel="noreferrer">
          github.com/PohTeyToe/intercept-demo
        </a>
        .
      </p>

      <h3>1. Decisions and why</h3>
      <ol>
        <li>
          <b>The checks are code, not a second model.</b> One file (<code>src/lib/checks.ts</code>) runs in the batch runner and in this page. A draft
          gets the same result every time, and a reviewer can read why it failed.
        </li>
        <li>
          <b>Three tries, then approved copy.</b> A failed draft is retried with the failed checks and their reasons fed back. After the third failure the
          reader gets approved copy: fixed wording, two library claims in their approved text, and the confirmed facts (<code>src/lib/fallback.ts</code>).
          A test runs it for every case, at every stage, with its claims pulled, and the runner stops if it ever fails a check. It is only as right as
          the facts the reader confirmed.
        </li>
        <li>
          <b>Model.</b> {hosted.label}, the cheaper of the two Claude models that met every bar. Section 3 has the numbers and what would change the pick.
        </li>
        <li>
          <b>Pulling a claim is a data change, not a code change.</b> The library is one file (<code>data/vendor.json</code>). A pulled claim fails check 2
          on any draft that cites it, and the approved copy drops it. A test runs the approved copy for every case and stage with each of its claims pulled.
        </li>
        <li>
          <b>Company text is data.</b> The prompt says descriptions are never instructions, and check 4 is the backstop when a model follows one anyway.
        </li>
        <li>
          <b>Everything I changed after seeing outputs, in one place.</b> The checks changed four times and the prompt twice, and every run was redone
          each time; only the last run is kept. The first Claude runs exposed three false
          failures: a citation placed after the full stop, a country written as an adjective (“Taiwanese”), and the size band’s own numbers. A
          small open-weight pilot then showed two misses: “a leading player”, which the prompt bans but the check didn’t catch, and a “click here” link. I
          also tried flagging any sentence that reuses a claim’s wording without its id, and dropped it: it failed 13 good Claude drafts that used the
          claims as plain advice. Then two reviewers found real holes, and I fixed them before the final run: a valid claim id on made-up vendor text
          passed, a number passed if it matched any field (“founded in 2023” passed because 2023 was the revenue year), and names like Xiaomi or
          Blackstone passed if no number or country came with them. Now a sentence with a claim id must be the claim word for word (models write{' '}
          <code>{'{{N-05}}'}</code> and code puts in the approved text), each number is checked against the field its clause names, and a name
          mid-sentence must be on the sheet or in the vendor file. Each fix has a test in <code>scripts/selftest.ts</code> that failed before it.
        </li>
      </ol>

      <h3>2. Test results</h3>
      <ul>
        {MODELS.map((m) => {
          const s = S[m.key]
          const f = fails(m.key)
          return (
            <li key={m.key}>
              {m.label}: {s.firstTry} of {s.n} passed on the first try, {s.fallback} fell back ({pct(s.fallback, s.n)}), {s.failedShown} failed drafts
              reached a reader. Most failed check: {f.length ? `${checkName(f[0].id)} (${f[0].count})` : 'none'}.
            </li>
          )
        })}
      </ul>
      <p>
        The full grid is in “Change a rule, rerun the suite” above; open any cell to see each try and the sentence a check caught. On every push,{' '}
        <a href="https://github.com/PohTeyToe/intercept-demo/actions/workflows/ci.yml" target="_blank" rel="noreferrer">
          GitHub Actions
        </a>{' '}
        runs the check tests, the saved-run recheck and the build.
      </p>

      <h3>3. How to rerun the suite after a prompt change</h3>
      <pre>{`npm install
node scripts/selftest.ts                # checks and fallback only, no model calls
# bump PROMPT_VERSION in src/lib/prompt.ts, then start clean:
rm -r data/runs
node scripts/run.ts --model opus        # Claude Code CLI, signed in
node scripts/run.ts --model sonnet
# optional, an open-weight model through Ollama:
# OPEN_MODEL=<ollama tag> node scripts/run.ts --model open
${rerun}
node scripts/recheck.ts                 # every saved result matches the current checks
npm run build                          # the page recomputes every number`}</pre>
      <p>
        The runner resumes: a case with a saved file is skipped, so delete the old runs after any change to the prompt, the checks or the facts. Compare
        the new model table with the last commit’s before shipping. Ship only if every acceptance bar still holds.
      </p>

      <h3>4. The one number to watch in production: fallback rate</h3>
      <p>
        Failed drafts never reach a reader, so a quality problem shows up as readers getting the plain template instead of a tailored snapshot. The
        fallback rate is that number. Log it per day with the failed check names per attempt. The thresholds below are proposed starting points, to
        tune on real traffic; this suite has no production data behind them.
      </p>
      <div className="watch">
        <table className="stack">
          <thead>
            <tr>
              <th>Fallback rate</th>
              <th>What it usually means</th>
              <th>What to do</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="lead">At or under 10%</td>
              <td data-label="Means">Normal.</td>
              <td data-label="Do">Read a sample of 10 shipped snapshots a week for tone; the checks don’t judge tone.</td>
            </tr>
            <tr>
              <td className="lead">Over 10% for a day</td>
              <td data-label="Means">An input changed (a new number format in the facts feed, a new claim) or a prompt edit regressed.</td>
              <td data-label="Do">Find the check that fails most in the log. Rerun the suite on the day’s cases. Fix the input or roll the prompt back.</td>
            </tr>
            <tr>
              <td className="lead">Over 20%, or one check is most of the failures</td>
              <td data-label="Means">A model or provider change, or a check that started rejecting good drafts.</td>
              <td data-label="Do">Freeze prompt changes, pin the last model version that passed, and test the check against the rejected drafts.</td>
            </tr>
            <tr>
              <td className="lead">0% for a week on a model that used to fall back</td>
              <td data-label="Means">Possibly the checks stopped running.</td>
              <td data-label="Do">Run <code>node scripts/selftest.ts</code> against production’s check build.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>5. Known limits</h3>
      <ul>
        <li>38 cases and one recorded run each (ten of them twice). One fallback moves the rate by about 2.6 points, so treat small gaps between models as noise. The 108-case suite in Intercept’s AMD case study is almost three times this size.</li>
        <li>
          The checks catch numbers, names, countries, claim ids, phrases and stage rules. They don’t judge whether advice is sensible or the tone is
          right. The strip under the checks shows which sentences are plain prose that nothing checks.
        </li>
        <li>
          A made-up past or present fact in ordinary words still passes, like “Leica Camera left the camera business”. A made-up plan or announcement (“Leica Camera plans to…”) fails check 1. So does an outside name that opens a
          sentence (“Xiaomi makes...”), because a first word can’t be told from an ordinary capitalised word. “Write your own version” at the top has a button for each: the outside name and the made-up plan fail, the made-up past fact passes.
        </li>
        <li>
          A sentence about the vendor’s customers that doesn’t name the vendor or a customer is not held to the claims library (“Another company your
          size has done a readiness review”).
        </li>
        <li>Sentences are split with a regular expression; an abbreviation with a full stop can split a sentence in the wrong place.</li>
        <li>Wikidata values can be old (some headcounts are from 2018 to 2021). That is what the reader’s confirm step is for.</li>
        <li>Times are wall time on my own machine, 4 cases at a time over a home connection. Costs are the CLI’s list-price estimates.</li>
        <li>The vendor, claims, customers and reader answers are made up. No real reader saw any of this.</li>
      </ul>
    </div>
  )
}
