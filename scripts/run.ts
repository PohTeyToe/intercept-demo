// Offline runner: write each case with one model, check it, retry up to two more
// times with the failed checks fed back, then fall back to approved copy.
// Resumable: a case with a saved run file is skipped.
//
//   node scripts/run.ts --model opus|sonnet|open [--cases id,id] [--rep 1|2] [--jobs 4]
//
// Claude models go through the Claude Code CLI (`claude -p`), no tools, no MCP, no
// project settings. The open-weight model goes through Ollama's HTTP API
// (OLLAMA_URL, default http://127.0.0.1:11435, an ssh tunnel to the box that runs it).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Attempt, Case, Run } from '../src/lib/types.ts'
import { allPass, render, runChecks } from '../src/lib/checks.ts'
import { caseMessage, retryMessage, SYSTEM, PROMPT_VERSION } from '../src/lib/prompt.ts'
import { fallback } from '../src/lib/fallback.ts'

const MODELS = {
  opus: { id: 'claude-opus-5-5', kind: 'claude' },
  sonnet: { id: 'claude-sonnet-5-5', kind: 'claude' },
  // Any open-weight model Ollama serves: OPEN_MODEL=<ollama tag>. None is in the saved runs yet.
  open: { id: process.env.OPEN_MODEL ?? '', kind: 'ollama' },
} as const
type Key = keyof typeof MODELS

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : def
}
const key = arg('model') as Key
if (!MODELS[key] || !MODELS[key].id) throw new Error('--model opus|sonnet|open (open needs OPEN_MODEL set)')
const model = MODELS[key]
const rep = Number(arg('rep', '1'))
const jobs = Number(arg('jobs', model.kind === 'ollama' ? '1' : '4'))
const only = arg('cases')?.split(',')
const OLLAMA_URL = process.env.OLLAMA_URL ?? 'http://127.0.0.1:11435'
const OLLAMA_OPTIONS = { temperature: 0.8, num_ctx: 8192 }

const { cases } = JSON.parse(readFileSync('data/cases.json', 'utf8')) as { cases: Case[] }
const todo = cases.filter((c) => !only || only.includes(c.id))
const outDir = join('data', 'runs', key)
mkdirSync(outDir, { recursive: true })
const work = join(tmpdir(), 'intercept-demo-run')
mkdirSync(work, { recursive: true })
const sysFile = join(work, 'system.txt')
writeFileSync(sysFile, SYSTEM)

function clean(text: string) {
  return text.trim().replace(/^```(?:markdown|md)?\s*\n/, '').replace(/\n```\s*$/, '').trim()
}

function callClaude(message: string): Promise<{ text: string; costUsd: number | null; resolved?: string }> {
  return new Promise((resolve, reject) => {
    const p = spawn(
      'claude',
      ['-p', '--model', model.id, '--system-prompt-file', sysFile, '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence', '--output-format', 'json'],
      { cwd: work },
    )
    let out = ''
    let err = ''
    p.stdout.on('data', (d) => (out += d))
    p.stderr.on('data', (d) => (err += d))
    p.on('error', reject)
    p.on('close', (code) => {
      try {
        const j = JSON.parse(out)
        if (j.is_error) return reject(new Error(`claude error: ${j.result ?? err}`))
        resolve({ text: j.result, costUsd: j.total_cost_usd ?? null, resolved: Object.keys(j.modelUsage ?? {})[0] })
      } catch {
        reject(new Error(`claude exit ${code}: ${err || out.slice(0, 300)}`))
      }
    })
    p.stdin.end(message)
  })
}

async function callOllama(message: string): Promise<{ text: string; costUsd: null }> {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    body: JSON.stringify({
      model: model.id,
      stream: false,
      options: OLLAMA_OPTIONS,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: message },
      ],
    }),
  })
  if (!res.ok) throw new Error(`ollama ${res.status}: ${await res.text()}`)
  const j: any = await res.json()
  return { text: j.message.content, costUsd: null }
}

const call = (m: string) => (model.kind === 'claude' ? callClaude(m) : callOllama(m))

async function runCase(c: Case): Promise<void> {
  const file = join(outDir, `${c.id}.r${rep}.json`)
  if (existsSync(file)) return
  const attempts: Attempt[] = []
  let message = caseMessage(c)
  for (let n = 1; n <= 3; n++) {
    const t0 = Date.now()
    let draft = ''
    let raw = ''
    let costUsd: number | null = null
    let error: string | undefined
    for (let tries = 0; tries < 3; tries++) {
      try {
        const r = await call(message)
        raw = clean(r.text)
        draft = render(raw)
        costUsd = r.costUsd
        error = undefined
        break
      } catch (e) {
        error = String(e).slice(0, 300)
        await new Promise((r) => setTimeout(r, 5000))
      }
    }
    const ms = Date.now() - t0
    const checks = runChecks(c, draft)
    const pass = !error && allPass(checks)
    attempts.push({ n, draft, ...(raw !== draft ? { raw } : {}), checks, pass, ms, costUsd, ...(error ? { error } : {}) })
    if (pass) break
    message = retryMessage(c, draft, checks.filter((x) => !x.pass))
  }
  const last = attempts[attempts.length - 1]
  const passed = last.pass
  const shown = passed ? last.draft : fallback(c)
  const shownChecks = runChecks(c, shown)
  // The approved copy is the last line of defence: if it fails a check (say a library edit broke it), stop the run.
  if (!allPass(shownChecks)) throw new Error(`${c.id}: the text a reader would see fails ${shownChecks.filter((x) => !x.pass).map((x) => x.id).join(', ')}`)
  const costs = attempts.map((a) => a.costUsd)
  const run: Run = {
    caseId: c.id,
    model: model.id,
    rep,
    attempts,
    outcome: passed ? (attempts.length === 1 ? 'first-try' : 'after-retry') : 'fallback',
    shown,
    shownChecks,
    totalMs: attempts.reduce((s, a) => s + a.ms, 0),
    totalCostUsd: costs.every((x) => x == null) ? null : costs.reduce<number>((s, x) => s + (x ?? 0), 0),
    finishedAt: new Date().toISOString(),
  }
  writeFileSync(file, JSON.stringify(run, null, 2))
  console.log(`${key} ${c.id} r${rep}: ${run.outcome} after ${attempts.length} (${(run.totalMs / 1000).toFixed(1)}s)`)
}

const meta = join(outDir, 'meta.json')
if (!existsSync(meta)) {
  writeFileSync(
    meta,
    JSON.stringify(
      {
        model: model.id,
        via: model.kind === 'claude' ? 'Claude Code CLI, claude -p, no tools, no MCP, no settings, CLI default sampling' : `Ollama /api/chat, options ${JSON.stringify(OLLAMA_OPTIONS)}`,
        prompt: PROMPT_VERSION,
        startedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  )
}

const queue = [...todo]
await Promise.all(
  Array.from({ length: jobs }, async () => {
    while (queue.length) await runCase(queue.shift()!)
  }),
)
console.log(`${key} r${rep} done`)
