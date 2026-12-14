// For each wording keep the number fixed and move ownership. The stray
// mention of Nestlé in the Acme control cannot license a sheet comparison.
const qualifiers = ['', 'roughly ', 'some ', 'more than ', 'over ']
const times = ['now', 'currently', 'today']
const templates = [
  ['% now employs # people', 'exceeding its target'],
  ['% now has a total workforce of #', 'up from last year'],
  ["%'s global headcount now stands at #", 'making it a large employer'],
  ['% now reports revenue of #', 'surpassing its target'],
  ["%'s revenue is now #", 'and it invests in training'],
  ['% now generates # in annual sales', 'according to its annual report'],
] as const

export const assignments = templates.flatMap(([pattern, trailing], i) =>
  times.flatMap((time) =>
    qualifiers.map((q) => {
      const bound = q === 'over ' || q === 'more than '
      const wrong = i < 3 ? '410,000' : 'CHF 130 billion'
      const right = i < 3 ? (bound ? '260,000' : '270,000') : bound ? 'CHF 80 billion' : 'CHF 89.5 billion'
      const clause = pattern.replace('now', time).replace('#', q + wrong)
      const text = clause.replace('%', 'Nestlé') + (trailing.startsWith('and ') ? ' ' : ', ') + trailing + '.'
      return {
        text,
        corrected: text.replace(wrong, right),
        other: text.replace('Nestlé', 'Acme'),
        nearby: clause.replace('%', 'Acme') + ', while Nestlé reviews its own figures.',
        reported: 'Nestlé says ' + clause.replace('%', 'Acme') + '.',
        unowned: clause.replace("%'s", 'Its').replace('%', 'It') + '.',
      }
    }),
  ),
)

export const scope = [
  'Nestlé employs 410,000 workers, including contractors.',
  'Nestlé employs 410,000 people in Europe.',
  'Nestlé has 410,000 employees and contractors.',
  'Nestlé now employs 410,000 people as contractors.',
  'Nestlé currently employs over 410,000 people across its suppliers.',
  'Nestlé hopes to employ 410,000 people.',
  'Nestlé employs 410,000 people through its suppliers.',
  'Nestlé and Acme now employ 410,000 people.',
  'Nestlé’s supplier now employs some 410,000 people.',
  'Nestlé believes Acme currently reports CHF 130 billion in revenue.',
  'Nestlé recently compared Acme’s global headcount of 410,000 with its own.',
  'Nestlé reports that Acme now employs 410,000 people.',
  'Nestlé has a supplier with reported revenue of CHF 130 billion.',
  'If Nestlé had CHF 130 billion in sales, it could invest more.',
  'Nestlé now employs roughly 270,000 people.',
  'Nestlé now employs over 250,000 people.',
]
