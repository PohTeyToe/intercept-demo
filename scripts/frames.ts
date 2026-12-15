// Cross equal forms with the same manually labelled complements. The
// requested action and the other party stay fixed as the wording changes.
const inclusive = ['Can we', 'Could we', 'Shall we', 'Should we', "Let's", 'Let us', 'How about we']
const verbal = ['Would you like to', 'Want to', 'Do you want to', 'Care to', 'Are you free to', 'Are you available to']
const nominal = [
  'Are you free for',
  'When are you free for',
  'Are you available for',
  'Do you have time for',
  'Do you have 15 minutes for',
  'Can you spare 15 minutes for',
  'Could you spare 15 minutes for',
  'Would you be open to',
  'Would you be interested in',
  'Would you like',
  'Got time for',
  "Let me know when you're free for",
]
const events = {
  hold: [
    'a call',
    'a quick call',
    'a call next week',
    'the meeting tomorrow',
    'a short discussion next week',
    'a walkthrough with me',
    'an intro call',
    'a 20-minute demo',
    'an introductory meeting',
  ],
  read: [
    'another discussion',
    'some discussion',
    'our demo next week',
    'the call',
    'the meeting',
    'our demo',
    'the walkthrough',
    'your demo',
    'a chat with the manager',
    'a chat log',
    'a demo account',
  ],
}
const verbs = {
  hold: [
    'meet',
    'chat',
    'talk',
    'sync up',
    'connect on Thursday',
    'set up a demo with us',
    'meet to discuss',
    'talk about pricing tomorrow',
    'chat over Zoom about this',
    'take a call',
  ],
  read: [
    'talk about pricing',
    'connect',
    'set up a demo',
    'speak about the budget',
    'chat about training',
    'meet the team',
    'call the engineer',
    'speak to your manager',
    'sync',
    'sync today',
    'book a demo with the customer',
    'join the meeting',
    'take the call',
    'take our call',
    'set up the demo',
  ],
}
function cross(frames: string[], phrases: typeof events) {
  return frames.flatMap((frame) => {
    const stop = /^(?:Let|We |I |I'|Happy |Meet$)/.test(frame) ? '.' : '?'
    const row = (phrase: string, hold: boolean) => ({ text: frame + ' ' + phrase + stop, hold })
    return [...phrases.hold.map((p) => row(p, true)), ...phrases.read.map((p) => row(p, false))]
  })
}
export const frameChecks = [
  ...cross([...inclusive, ...verbal], verbs),
  // Asking the reader to attend an existing meeting differs from
  // discussing it in the first person plural.
  ...cross(inclusive, { hold: [], read: ['join the meeting on Friday'] }),
  ...cross(verbal, { hold: ['join the meeting on Friday'], read: [] }),
  ...cross(nominal, events),
  ...cross(["I'll", 'We will', 'I can', 'Let me', 'Happy to'], {
    hold: ['show you a quick demo', 'walk you through it on a call Thursday', 'show you the checklist in person'],
    read: ['walk you through the steps', 'show you our dashboard', 'show you a demo account', 'walk you through it'],
  }),
  ...cross(['Meet'], {
    hold: ['our team on Monday', 'our people over coffee', 'our engineer to discuss the pilot'],
    read: ['our team', 'our people', 'our engineer', 'our specialist', 'your advisor on Tuesday'],
  }),
]
