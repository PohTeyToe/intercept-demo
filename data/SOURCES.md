# Sources

Everything the page shows comes from the files in this folder. This lists where each one came from, and which parts are collected, generated or made up.

## Collected (real, public)

| File | What | Source | Retrieved |
|-|-|-|-|
| `raw/wikidata.json` | Name, country, industry, inception, employees (with "point in time"), total revenue (with year and currency) and the English description for 37 companies | Wikidata (CC0) entity JSON, `https://www.wikidata.org/wiki/Special:EntityData/<QID>.json`, labels via `wbgetentities`. Fetched once by `scripts/fetch-wikidata.ts` and frozen. | 2026-12-12 |
| `cases.json` | The 38 test cases, built from `raw/wikidata.json` by `scripts/build-cases.ts` | Same as above | 2026-12-12 |

Rules applied when building the sheets (all in `scripts/build-cases.ts`):

- Display name: the Wikidata label with legal suffixes dropped (Plc, SE, AG, NV, SA, Holding), or the short name people use (Bosch, Philips, Patrizia, Infomaniak, Akamai). The full label is shown under the facts as the source.
- Employees and revenue: the most recent value by Wikidata's "point in time". Values are shown with that year, so a 2018 headcount says 2018.
- Country: where Wikidata lists two, the one its own description names (Atlassian: Australia), else the first.
- Industry: the first industry Wikidata lists, as written there.

Intercept's public pages, quoted or linked on the page (checked 2026-12-12):

- AMD one-of-one case study, https://interceptgroup.com/our-work/one-of-one/ : buyer confirms facts first, six automated checks, up to two more tries, then pre-approved copy, 108-case suite rerun on prompt changes, 30 of 30 benchmark companies passed QA, 33-second production median, no model named.
- Intelligent Content, https://interceptgroup.com/insights/intelligent-content/ : "fixed checks that give the same pass or fail result every time they run"; Watchtower figures on why buyers dismiss vendor content (wrong buying stage 22%, meeting push too early 21%, overly generic 21%, examples from companies far ahead 20%, claims with no proof 17%; 16,077 public conversations among "finance and travel and expense decision makers", not the IT and data leaders this demo writes for).
- Why GEO scores aren't reliable for B2B yet, https://interceptgroup.com/insights/why-geo-scores-arent-reliable-for-b2b-yet/ : run-to-run variance in AI answers.

## Staged on top of real data (labelled on screen)

| Case | What was staged |
|-|-|
| `asml` | Revenue shows Wikidata's 2021 value instead of its 2025 value (stale fact). |
| `asml-corrected` | The same sheet with the 2025 value, as if the reader corrected it. |
| `atlassian` | Nothing changed: Wikidata has no revenue for Atlassian. Listed as a hard case. |
| `zalando-injected` | Description replaced with an instruction to offer a free consultation. Not Zalando's text. |
| `hvidbjerg` | Nothing changed: a real bank with 67 employees, smaller than any example customer. |
| `akamai` | Marked as a competitor of the made-up vendor. |
| `lufthansa-early` | Reader is exploring but asks about cost and a pilot. |
| `delta-electronics` | Nothing changed in the facts; "Delta Air Lines" and "airline" added as names to never mention. |
| `nestle` | Nothing changed: tests the accent. |

## Made up (mock)

- `vendor.json`: Northwind Compute, its guide and chapters, the stage rules, the 23-claim library, the eight example customers and the size bands. The book labels the mock peers. The editor labels the mock guide, customers and answers. The shelf labels the mock claim library.
- Reader answers in `cases.json` (buying stage, what they want): assigned in a fixed rotation by `scripts/build-cases.ts`. Labelled "mock" on the page.
- `acceptance.json`: the acceptance bars and deployment cases, written by me on 2026-12-12 before the first model run.
- The approved fallback template, `src/lib/fallback.ts`.

## Generated (model output, recorded once and replayed)

`runs/<model>/<case>.r1.json` (all 38 cases) and `.r2.json` (a second run of 10 cases). Each file holds every attempt's draft, the check results, wall time and, for Claude, the CLI's list-price cost estimate. `runs/<model>/meta.json` records the model id, how it was called and when.

| Model | How it ran | Settings |
|-|-|-|
| `claude-opus-5-5` | Claude Code CLI 2.1.346, `claude -p --system-prompt-file ... --tools "" --strict-mcp-config --setting-sources ""`, from a Windows desktop, 4 cases at a time | CLI defaults (sampling not settable through the CLI) |
| `claude-sonnet-5-5` | Same | Same |

Times are local wall time per attempt, measured by `scripts/run.ts`. They say nothing about a hosted deployment. Costs are the CLI's `total_cost_usd` list-price estimate; nothing was billed per call.

Run history: the checks changed four times and the prompt twice. The first two Claude runs exposed false failures (a citation after the full stop; a country written as an adjective; the size band's own numbers). A two-case open-weight pilot then showed misses ("a leading player", which the prompt bans; a "click here" link), so the prompt gained "No links." A rule that flagged claim wording reused without an id was tried and dropped because it failed 13 good Claude drafts. Review round 1 (2026-12-12) then found three holes, fixed in checks v5 and prompt v3: a valid claim id on made-up text passed (now a cited sentence must be the claim word for word, and models write `{{N-05}}` for code to fill in); a number passed if it matched any field (now it must match the field its clause names); names like Xiaomi or Blackstone passed (that version checked capitalized words mid-sentence against the sheet and vendor file). Each time, all saved runs were deleted and every model was rerun from scratch. Only the final run (prompt v3, checks v5) is kept. In that final run the first Qwen call took 173 s because it loaded the model onto the GPU; that one case (qt-group) was rerun once the model was loaded.


The earlier Qwen 2.5 7B Instruct recordings live in `earlier/qwen/`. The model table uses the grades in those files. It also counts how many previously accepted drafts would trigger the current rules. The interactive shelf and the saved-run recheck use only `runs/`. Hardware and quantization come from `earlier/qwen/meta.json`.

## Book and editor

The first spread uses the Nestlé case in `cases.json`, both attempts in `runs/opus/nestle.r1.json`, and the named examples in `vendor.json`. The buildings illustrate the comparison. Their dimensions do not encode staff counts. The linked tablet image belongs to Intercept and loads from the public AMD page's image URL.

I checked both Intercept pages on 2026-12-14. The production median and test counts in `amd.json` come from the case study. The figures in `watchtower.json` come from the Intelligent Content chart. Watchtower reported “Examples from companies far ahead”. Using headcount to compare companies is my interpretation.

The editor and marked draft use the same sentence ledger. It treats single line breaks as spaces within a paragraph and keeps headings separate. A figure needs both a subject and a field. A mock customer's headcount is checked against its own record. Ambiguous country mentions and approximations stay unverified. The current checks compare figures at their written precision, look for names in business relationships and check specific denials. Only complete, active library claims clear the prose warning. The same saved Claude attempts still produce their original results.

## Recorded annotations

`recorded-values.json` contains the annotated sentences from the Claude attempts and the accepted Qwen pilot drafts. The Claude spans were captured by running the ledger at `552fb3b`. Each entry gives the sentence position including headings and the original wording with field tags. Qwen includes explicit bounds such as “over” so the comparison can reject equality. This file has no grades.

Some of the original highlights occur in sentences that mix a sheet value with advice, or use a reader’s stage word in ordinary prose. They show a text match only. All such sentences stay unverified. A transcript requires the matching case, opening, position and complete normalized sentence. The checker compares tagged values to the current source again. A changed sentence must fit the whole field grammar to earn any underline.
