# One-of-One Snapshots, Checked by Code

[Live demo](https://intercept-demo.vercel.app) · [CI](https://github.com/PohTeyToe/intercept-demo/actions/workflows/ci.yml) · [Abdallah Safi](https://github.com/PohTeyToe)

The first draft of a guide for Nestlé cited Calder Instruments as a customer example. The company sheet puts Nestlé at 270,000 employees in 2023. The mock library gives Calder 7,500. The size rule rejected the draft. The next attempt dropped Calder and kept Oakridge, a larger customer already in the first draft. [Read both attempts](data/runs/opus/nestle.r1.json).

This is an independent experiment based on [Intercept’s public AMD e-book](https://interceptgroup.com/our-work/one-of-one/). Intercept had no role in it. The case study describes the review process but leaves the rules, model and fallback rate unspecified. I wrote the checks and measured the models here.

## Try it

- **Open the book.** Pause the replay or switch drafts. Nestlé has 36 times as many employees as Calder. Flip to the retry to see which example survived. Type a sentence below the book or click **Try** to check the example in the accepted Nestlé draft. Pick another mock customer to run just the size rule.
- **Break it.** Type a meeting request in the editor. Read each failure inline or expand the sentence count for the limits of the checks. Open the marked draft, then reset the text and try inventing a past event. Only a complete, cited claim from the active mock library clears the prose warning. The strip and the marked draft share one sentence ledger. Underlines identify the individual values checked. A country, number, reader answer or chapter cannot establish the rest of a sentence.
- **Pull a claim.** Removing the survey figure blocks 72 of the 76 saved Claude drafts. Each spine opens a draft. Changing a buying stage affects that company across both models. Typed edits apply to the editor alone.
- **Model table.** Change the audience size or where the data can go. Open a model for its original results. The slider scales recorded means before rounding.
- **Handoff.** Review the design, reproduction commands and limits. The e-book illustration is original. The tablet photo loads from Intercept’s linked public case study.

## Run locally

Use Node 24 and npm. The site uses React, TypeScript and Vite. Vercel builds the static site in `dist/`. The browser keeps edits in memory and makes no model requests. The commands below require no model account or API key.

```sh
npm ci
npm test
npm run lint
npm run build
npm run preview
```

For development use `npm run dev`. CI runs the self-tests, the recording recheck, TypeScript and the production build. The self-tests include [editor inputs and expected results](scripts/editor-cases.ts), fallback and claim withdrawals, the illustrated comparison, Qwen grading and price estimates. The recheck compares every saved Claude attempt and final result with the current rules.

The [editor tests](scripts/review-inputs.ts) and [sentence tests](scripts/review-sentences.ts) cover soft wraps, quotes, citation placement and ambiguous figures. [Generated edits](scripts/metamorphic.ts) exercise 520 different invitations in every Claude attempt. [Negative controls](scripts/non-contact.ts) cross request frames with ordinary tasks and insert other companies around the sheet values. The tests compare the exact 849 highlights with a digest captured at `552fb3b`, then add words to each of the 227 marked sentences and require the highlights to disappear.

The [contact rule](src/lib/meeting.ts) checks the proposed action, participants and timing. “Let’s meet our team” can introduce a chapter. “Would you like to meet with our sales team?” asks the reader to join a meeting. “Are you free tomorrow for the meeting?” names a time and asks about the reader’s availability. “Would the demo work tomorrow?” can refer to software. A demo question followed immediately by directions to a video or page stays unverified unless the question establishes contact separately.

### Meeting checks

Claude Opus 5.5 supplied the independent [controls](scripts/round12/review-innocent.txt) and [invitations](scripts/round12/review-invitations.txt). The [regression test](scripts/round12/test.ts) inserts each full input into Nestlé’s accepted draft and reports every missed invitation. The meeting rule caught **42 of 54 invitations** and flagged **0 of 309 controls**. Nine controls separately triggered Claims because they made uncited statements about the vendor.

The [round 10 invitations](scripts/round10/invitations.txt), [round 11 invitations](scripts/round11/invitations.txt) and [round 11 controls](scripts/round11/innocent.txt) were written before the rule change in each round by Codex, the same agent that implemented the rule. The reviewer classified two undated Zoom and Teams questions as invitations. Both now count toward the 52 invitations, leaving 98 controls. The [measurement script](scripts/measure.ts) reports each sample separately and includes misses in its totals.

| Sample written before the rule change by Codex | Meeting holds |
| --- | --- |
| Round 10 invitations | 26 of 50 |
| Round 11 invitations after reclassification | 28 of 52 |
| Round 11 controls after reclassification | 0 of 98 |

On earlier sets seen during development, the rule caught 8 of [50 original invitations](scripts/invitations.ts), 10 of [40 in review four](scripts/review-requests.ts), 9 of [40 in review five](scripts/review-five.ts), 26 of [40 in review six](scripts/review-six.ts), 28 of [42 in review seven](scripts/contact-coverage.ts) and 43 of [50 in review eight](scripts/review-eight.ts).

The [frame checks](scripts/frames.ts) compare equivalent requests. Codex also wrote [116 examples](scripts/round12/examples.ts) before changing the rule in round 12. They test the four requested changes and distinguish a recorded demo from a request to meet.

## Evidence and limits

[Company records](data/cases.json) come from Wikidata under CC0. Dates matter. For example the Nestlé headcount is from 2023. The test cases include staged inputs such as an older ASML revenue figure, a hostile instruction in a company description and a competitor flag. [Sources](data/SOURCES.md) identifies each one. The buyer research on the book and beside individual checks comes from [Intercept Watchtower](https://interceptgroup.com/insights/intelligent-content/) and covers finance and travel and expense buyers. The research discusses examples from companies far ahead. Headcount is my test for comparability.

[Northwind Compute](data/vendor.json), the guide, customers, claims, size bands, buyer answers and approved template are mock. No buyer received an email. The model drafts, run times and Claude list-price estimates are recorded. Costs are projections, and timings include local machine and network overhead.

The [runner](scripts/run.ts) prompts the model with the confirmed sheet and reader answers. A format gate and [six rules](src/lib/checks.ts) inspect the draft. The runner returns failed checks to the model for up to two more attempts. If all attempts fail, it checks [approved copy](src/lib/fallback.ts) before returning it. Browser edits skip generation and can preview the checked template directly. Neither the rules nor the [sentence strip](src/lib/ledger.ts) can establish the truth of arbitrary prose. For new wording, the entire sentence must fit one company and its fields. A leftover word cancels all the underlines. An explicit subject can carry over to the next sentence in a list of facts. A soft line break does not change a claim. A figure must equal the source rounded at the precision shown. Plain employee counts must match exactly. Estimates never earn an underline. The checker flags an estimate only when the source would round differently and the gap exceeds one unit in the source’s second significant digit. For Nestlé that means more than CHF 1 billion or 10,000 employees. The [prose tests](scripts/prose.ts) pair 30 incorrect figures with their corrections. A figure in a longer sentence can trigger a contradiction when the wording clearly identifies the owner and field. The checker accepts one of “now”, “still”, “currently”, “today”, “presently”, “already” and “also” before the verb. Unlisted modifiers and unfamiliar trailing clauses can hide incorrect figures. Those sentences stay unverified. The [90 paired tests](scripts/assignments.ts) swap the company while holding the number fixed. They also test corrected figures, reporting verbs, nearby company names and missing subjects. A count that includes contractors stays unverified because the sheet counts employees. Explicit bounds such as “over” are strict. Names in business relationships and direct denials can trigger a rule. Other prose still needs a reader.

Unchanged lines in the original recordings keep their [recorded annotations](data/recorded-values.json). These include mixed prose that the narrower grammar cannot parse. The checker rechecks each tagged value against the current sheet or reader answer and leaves the prose marked for review. Editing a line invalidates its annotations. No verdict is stored in the annotations.

## Recorded comparison

I set the [acceptance bars](data/acceptance.json) before running the models. Across 38 cases, no rejected draft could reach the simulated reader, at most 10% could use the template, and median elapsed time had to stay at or below 60 seconds.

- Claude Sonnet 5.5 passed all 38 on the first attempt, with no fallbacks. It took a median 6.8 seconds and cost an estimated $13 per 1,000 snapshots. It was the cheaper hosted model that met the bars on this suite.
- Claude Opus 5.5 passed 35 initially. Retries rescued the remaining three. The median was 9.7 seconds and the estimate was $29 per 1,000. Both Claude models repeated their outcomes on all ten repeated cases. Wording varied.
- [Earlier Qwen 2.5 7B Instruct run](data/earlier/qwen/meta.json) used Ollama and one 8 GB RTX 3070. It passed 25 initially, used the template on six and cited no vendor claims in its 32 passing drafts. Original grades are retained. Today’s checks reject three original acceptances. Accenture and Leica Camera include unsupported plans. Bosch says “over 413,000” against a sheet value of exactly 413,000. The Lufthansa draft passes because the instructions “Explore” and “Evaluate” no longer count as unknown names. Qwen is excluded from the Claude recheck and interactive shelf.

Every model kept failing drafts out under the rules used at recording time. I have no recommendation yet for processing confined to the client’s account. A newer open-weight model and Claude via Bedrock or Vertex AI still need the same evaluation.

## After a prompt change

Use the **Handoff → Rerun** Bash commands on the page. They list the exact repeat cases. Save the previous results outside `data/runs/` before recording a new set because the runner resumes existing files. A fresh Claude run requires a signed-in Claude Code CLI and consumes model usage. The optional Ollama runner takes `--model open`, `OPEN_MODEL` and `OLLAMA_URL`.

Use `node scripts/recheck.ts` and `node scripts/summary.ts` to compare the fresh run against the baseline. The book depends on the recorded Nestlé rejection and retry. If the new evidence differs, restore the baseline or select a new supported example and update its tests before publishing. Run `npm test` and `npm run build` before release.
