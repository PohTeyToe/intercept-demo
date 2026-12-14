// Fetch public company facts from Wikidata (CC0) once and freeze them.
// Usage: node scripts/fetch-wikidata.ts <out.json> Name1=Q123 Name2 ...
// A bare name is resolved with wbsearchentities; Name=Qid pins the entity.
import { writeFileSync } from 'node:fs'

const UA = 'intercept-demo/1.0 (https://github.com/PohTeyToe; 159722339+PohTeyToe@users.noreply.github.com)'
const API = 'https://www.wikidata.org/w/api.php'

async function get(url: string): Promise<any> {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
    if (res.ok) return res.json()
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)))
  }
  throw new Error(`fetch failed ${url}`)
}

async function search(name: string): Promise<string> {
  const j = await get(`${API}?action=wbsearchentities&format=json&language=en&type=item&limit=1&search=${encodeURIComponent(name)}`)
  if (!j.search?.length) throw new Error(`no match for ${name}`)
  return j.search[0].id
}

type Stmt = { value: any; time?: string; rank: string }

function stmts(entity: any, pid: string): Stmt[] {
  return (entity.claims?.[pid] ?? [])
    .filter((c: any) => c.mainsnak?.snaktype === 'value' && c.rank !== 'deprecated')
    .map((c: any) => ({
      value: c.mainsnak.datavalue.value,
      time: c.qualifiers?.P585?.[0]?.datavalue?.value?.time,
      rank: c.rank,
    }))
}

const year = (t?: string) => (t ? Number(t.slice(1, 5)) : undefined)

function series(entity: any, pid: string) {
  return stmts(entity, pid)
    .map((s) => ({ amount: Number(s.value.amount), unit: String(s.value.unit ?? '1').split('/').pop()!, year: year(s.time), rank: s.rank }))
    .filter((s) => Number.isFinite(s.amount))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
}

async function labels(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50)
    const j = await get(`${API}?action=wbgetentities&format=json&props=labels&languages=en&ids=${chunk.join('|')}`)
    for (const [id, e] of Object.entries<any>(j.entities)) out[id] = e.labels?.en?.value ?? id
  }
  return out
}

const [outPath, ...args] = process.argv.slice(2)
const fetchedAt = new Date().toISOString()
const rows: any[] = []
for (const arg of args) {
  const [name, pinned] = arg.split('=')
  let qid = pinned
  if (!qid) {
    try {
      qid = await search(name)
    } catch {
      console.error(`skip: no Wikidata match for ${name}`)
      continue
    }
  }
  const j = await get(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`)
  const e = j.entities[qid] ?? Object.values<any>(j.entities)[0]
  rows.push({
    query: name,
    qid,
    label: e.labels?.en?.value,
    description: e.descriptions?.en?.value ?? null,
    revenue: series(e, 'P2139'),
    employees: series(e, 'P1128'),
    inception: year(stmts(e, 'P571')[0]?.value?.time),
    country: stmts(e, 'P17').map((s) => s.value.id),
    hqCountry: [] as string[],
    hq: stmts(e, 'P159').map((s) => s.value.id),
    industry: stmts(e, 'P452').map((s) => s.value.id),
  })
  await new Promise((r) => setTimeout(r, 300))
}
const ids = [...new Set(rows.flatMap((r) => [...r.country, ...r.hq, ...r.industry, ...r.revenue.map((x: any) => x.unit), ...r.employees.map((x: any) => x.unit)]))].filter((x) => /^Q\d+$/.test(x))
const names = await labels(ids)
for (const r of rows) {
  r.country = r.country.map((id: string) => names[id] ?? id)
  r.hq = r.hq.map((id: string) => names[id] ?? id)
  r.industry = r.industry.map((id: string) => names[id] ?? id)
  for (const s of r.revenue) s.unit = names[s.unit] ?? s.unit
}
writeFileSync(outPath, JSON.stringify({ source: 'Wikidata (CC0), https://www.wikidata.org', fetchedAt, rows }, null, 2))
for (const r of rows) {
  const rev = r.revenue[0]
  const emp = r.employees[0]
  console.log(`${r.qid}\t${r.label}\t${r.country.join('/')}\tinc ${r.inception}\temp ${emp?.amount}(${emp?.year})\trev ${rev?.amount} ${rev?.unit}(${rev?.year})\t${r.industry.slice(0, 2).join(', ')}`)
}
