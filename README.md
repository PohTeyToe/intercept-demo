# One-of-one snapshots, checked by code

[![CI](https://github.com/PohTeyToe/intercept-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/PohTeyToe/intercept-demo/actions/workflows/ci.yml) Live: https://intercept-demo.vercel.app

A small working version of the snapshot engine in Intercept's AMD case study: confirm the reader's company facts, write a short tailored snapshot, run six checks in plain code, retry twice with the failed checks fed back, then fall back to approved copy. The page opens on a real recorded run where a check catches a sentence and the retry fixes it. Then you change the rules (pull a claim from the library, change the reader's buying stage) or write your own version, and the same checks rerun in your browser on the page and on all 76 recorded snapshots. Lower down: which of two current Claude models to ship, and an operating handoff.

Built by Abdallah Safi, [github.com/PohTeyToe](https://github.com/PohTeyToe). Code: [github.com/PohTeyToe/intercept-demo](https://github.com/PohTeyToe/intercept-demo).

The design it follows is Intercept's public AMD case study (https://interceptgroup.com/our-work/one-of-one/). The six checks are my reading of it, since that page names six checks but doesn't list them. Intercept didn't ask for this and isn't involved.

## Run it

```
npm install
npm run dev          # http://localhost:5173
npm run build        # static site in dist/, no server, no keys
npx vite preview     # serve dist/
npm test             # check tests and saved-run recheck, no model calls (CI runs these and the build on every push)
```

Every model output was recorded beforehand and is replayed. The page makes no model calls. It deploys to any static host as is.

## What's in it

| Path | What |
|-|-|
| `src/lib/checks.ts` | The schema gate and the six checks, plus the one rule the visitor can change (pulled claims). The same file runs in the batch runner and live in the browser. |
| `src/lib/ledger.ts` | What backs each sentence: a library claim, a confirmed fact or reader answer, a chapter, or plain prose nothing checks. Shown as the strip under the checks. |
| `src/engine/` | The first screen: the recorded run replayed, the QA loop panel, rule changes, your own version. |
| `src/sections/Suite.tsx` | All 76 recorded snapshots rechecked against the visitor's rules. |
| `src/lib/prompt.ts` | The prompt every model gets, and the retry message. |
| `src/lib/fallback.ts` | The approved fallback: fixed wording, two library claims in their approved text, and the confirmed facts. It drops any claim legal has pulled. The runner stops if it ever fails a check. |
| `src/lib/summary.ts` | Every number on the page is computed here from the saved runs. |
| `scripts/fetch-wikidata.ts` | Fetches company facts from Wikidata once. |
| `scripts/build-cases.ts` | Builds the 38 cases (30 real companies, 8 hard cases). |
| `scripts/run.ts` | The runner: write, check, retry, fall back, save. Resumable. |
| `scripts/selftest.ts` | Tests the checks: every fallback passes (also with its claims pulled, at every stage), known-bad edits fail the right check. |
| `scripts/recheck.ts` | Reruns the current checks on every saved attempt and fails if any result differs. |
| `scripts/summary.ts` | Prints the model table from the saved runs. |
| `data/` | Cases, made-up vendor, acceptance bars, recorded runs. `data/SOURCES.md` lists every source. |

To rerun the suite after a prompt change: bump `PROMPT_VERSION`, delete `data/runs/`, then `node scripts/run.ts --model opus|sonnet` (Claude through a signed-in Claude Code CLI). `--model open` runs any open-weight model Ollama serves (`OPEN_MODEL=<tag>`, Ollama at `OLLAMA_URL`); no open-weight run is in `data/runs/`. The Handoff section on the page has the full steps.

## Results (recorded 2026-12-12, prompt v3, checks v5)

| Model | First-try pass | Fallback | Median time | Per 1,000 |
|-|-|-|-|-|
| Claude Opus 5.5 | 35/38 | 0/38 | 9.7 s | $29 (list-price estimate) |
| Claude Sonnet 5.5 | 38/38 | 0/38 | 6.8 s | $13 (list-price estimate) |
| Qwen 2.5 7B Instruct (Q4_K_M), earlier run | 25/38 | 6/38 (16%) | 2.8 s | no API cost, about 1.1 GPU-hours |

No failed draft reached a reader for either model. Pick: Sonnet 5.5 (met every bar at under half Opus's cost). A retry saved all 3 of Opus's first-try failures. On ten cases run twice, both models ended the same way every time. Pull claim N-05 (the survey figure) and 72 of the 76 recorded snapshots fail check 2.

The Qwen row is an earlier run (2026-12-12, same prompt v3 and checks v5) on one 8 GB RTX 3070 through Ollama, kept in `data/earlier/qwen/` and shown only in the model table. It misses the 10% fallback bar, and none of its 32 passing drafts cites a claim (it passes by leaving the vendor out), so no tested model is the pick yet for data that must stay in the client's cloud. Its runs were graded by the Dec 12 checks and are not in `data/runs/`, so `scripts/recheck.ts` and the suite skip them; the tighter checks of Dec 13 fail 3 of its shown drafts, and the page says so.

## Real and mock

- Real: company facts (Wikidata, CC0, fetched 2026-12-12, QID on every fact), Intercept's published design and Watchtower figures (linked), every model output, times and cost estimates.
- Replayed: the first screen streams a recorded Opus 5.5 run at reading speed. The page makes no model calls; when a rule change makes a draft fail, it goes straight to approved copy (live, it would get two more tries first). The page says this beside the draft.
- Staged on real data, labelled on the page: a stale revenue figure (ASML), an injected instruction in a description (Zalando), a competitor flag (Akamai), an early-stage reader who asks about cost (Lufthansa), names to never mention (Delta Electronics vs Delta Air Lines).
- Made up, labelled on the page: the vendor (Northwind Compute), its guide, claims library, example customers, the reader answers, the fallback template.

Times are local wall time (Claude through the CLI from a home desktop, 4 cases at a time) and say nothing about a hosted deployment.

## Changes and cuts

- 2026-12-13 rebuild: the first screen is now the engine working (a recorded run, the checks lighting, the retry), with rules the visitor can change and a box for their own version. The ratio table and the "what this isn't" box moved off it.
- 2026-12-13: the open-weight comparison is gone. It used Qwen 2.5 7B, a 2024 model, because that was what fit an 8 GB GPU; it was a floor, not a fair test of current open-weight models. The page now compares the two current Claude models and names an open-weight model, or Claude through Amazon Bedrock or Google Cloud Vertex AI in the client's account, as the next things to run for a client whose data must stay in its cloud. Neither is tested here. The earlier Qwen run came back the same day as one column of the model table, with its own note.
- The injection case was meant to show "which models followed it". Neither Claude model did, so check 4 is the backstop when one does.
- The checks changed four times and the prompt twice, after false failures, misses, and one review round. Each time every model was rerun from scratch; only the final run is kept. The history is in the Handoff section and `data/SOURCES.md`.

## What the checks don't catch

- A made-up past or present fact in ordinary words ("Leica Camera left the camera business"). A made-up plan or announcement about the company ("Leica Camera plans to...") fails check 1 since 2026-12-13.
- An outside name as the first word of a sentence ("Xiaomi makes..."). Names later in a sentence must be on the facts sheet or in the vendor file.
- A sentence about the vendor's customers that names neither the vendor nor a customer.
- Prompt text copied into a draft.
