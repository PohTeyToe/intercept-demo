export const HEADINGS = ['## Where you stand', '## What to focus on', '## Where to start in the guide']

export type Unit = {
  sentence: string
  heading: boolean
  recorded?: boolean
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
    const text = paragraph.map((line) => line.replace(/\s+/g, ' ')).join('\n')
    paragraph = []
    // Attach a post-period citation only on the same physical line.
    // A leading citation on a new line starts the next claim.
    const boundary = /[.!?][”"’']?(?: +[[(]N-\d{2}[\])])*(?=\s|$)/g
    let start = 0
    function emit(end: number) {
      const part = text.slice(start, end).trim().replace(/\s+/g, ' ')
      if (part) add(part)
      start = end
    }
    for (const match of text.matchAll(boundary)) emit(match.index + match[0].length)
    emit(text.length)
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
