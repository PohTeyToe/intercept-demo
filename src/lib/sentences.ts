export const HEADINGS = ['## Where you stand', '## What to focus on', '## Where to start in the guide']

export type Unit = {
  sentence: string
  heading: boolean
  values: { field: string; start: number; end: number }[]
  flags: Set<string>
}

// Normalize soft wraps before matching. Offsets in the ledger refer to this
// same text in both views. Keep headings and separate paragraphs distinct.
export function parseDraft(draft: string): Unit[] {
  const units: Unit[] = []
  function add(sentence: string, heading = false) {
    units.push({ sentence, heading, values: [], flags: new Set() })
  }
  let paragraph: string[] = []
  function flush() {
    if (!paragraph.length) return
    const text = paragraph.join(' ').replace(/\s+/g, ' ')
    paragraph = []
    // A citation after a full stop belongs to the previous sentence.
    for (let part of text.split(/(?<=[.!?])\s+/)) {
      const cite = part.match(/^(?:[[(]\s*N-\d{2}(?:\s*[,;/&]\s*N-\d{2})*\s*[\])]\s*)+/)
      const last = units.at(-1)
      if (cite && last && !last.heading) {
        last.sentence += ' ' + cite[0].trim()
        part = part.slice(cite[0].length)
      }
      if (part) add(part)
    }
  }
  for (const raw of draft.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) flush()
    if (line.startsWith('#')) add(line, true)
    else if (line) paragraph.push(line)
  }
  flush()
  return units
}
