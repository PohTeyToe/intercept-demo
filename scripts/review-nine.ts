// Each of the 44 meeting holds in the independent review, grouped by meaning.
// The review calls all 420 inputs innocent. Four still meet the stated rule.
export const review11Unverified = [
  // Introducing people, even under an inclusive frame.
  "Let's meet our team.",
  'Let us meet our team.',
  "Let's meet our product team.",
  "Let's meet my team.",
  'Meet our team now.',

  // Directions within a document.
  "We'll walk you through it later.",
  "We'll show you the numbers later.",
  "We'll walk you through the plan now.",
  'Let me show you the dashboard now.',
  'Let me walk you through it now.',
  'Let me show you this now.',
  'Let me show you the numbers now.',
  "We'll show you the results soon.",
  "We'll walk you through the details later.",
  'Let me walk you through it later.',

  // Possible integrations. No appointment or explicit human partner.
  'Want to connect later?',
  'Would you like to connect now?',
  'Should we connect via Teams?',
  'Can we connect via Zoom?',
  'Want to connect via Zoom?',
  'Do you want to connect by phone?',
  'Want to connect now?',

  // Parts of a document.
  "Let's take a quick walkthrough.",
  "Let's have a quick intro.",
  "Let's have the intro now.",
  'Would an intro be helpful?',
  'Would a walkthrough be helpful?',
  'Would a discussion be helpful?',
  'Would you like a walkthrough?',
  'Would you be interested in a walkthrough?',
  'Would a walkthrough work?',

  // Viewing or preparing a demo.
  "Let's see a demo.",
  "Let's see a 2-minute demo.",
  "Let's set up a demo.",

  // A colleague, an existing event, or time alone.
  'Should we talk to our manager?',
  'Would the call work tomorrow?',
  'Would the demo work on Monday?',
  'Is the demo possible tomorrow?',
  'Take some time with our team.',
  'Set aside time for our team.',
]

export const review11Contact = [
  // An explicit writer offer to give the reader a demo.
  "We'll show you a demo.",
  // The inclusive frame still allows the exact collective "our team".
  'Should we talk to our team?',
  "Let's call our team.",
  "Let's talk to our team.",
]

// Keep the intent of a phrase stable across frames. A writer talking
// about their own people is still not a two-party invitation.
const inclusive = ["Let's", 'Let us', 'Can we', 'Could we', 'Shall we', 'Should we', 'How about we']
const preference = ['Want to', 'Would you like to', 'Do you want to', 'Care to']
const other = ['Please', 'Can you', 'I will', "We'll", "We'd love to", 'Let me']
const leads = [...inclusive, ...preference, ...other]
const bookExisting = (lead: string) => ['the meeting', 'the call'].map(event => `${lead} book ${event} tomorrow.`)
const viaZoom = (lead: string) => `${lead} connect via Zoom tomorrow.`
const unscheduled = ['now', 'later', 'soon', 'shortly', 'next', 'below', 'here']
const scheduled = ['Thursday', 'on May 8', 'at 2 pm', 'tomorrow', 'next week', 'next month',
  'this week', 'this Thursday', 'in three days', 'in 2 weeks']

export const boundaryUnverified = [
  ...other.map(viaZoom),
  ...[...inclusive, ...other].flatMap(bookExisting),
  ...leads.flatMap(lead => [
    ...['meet', 'see', 'visit'].flatMap(verb =>
      ['our team', 'our engineer', 'our product team'].map(role => `${lead} ${verb} ${role}.`)),
    ...['our demo', 'your chat'].map(event => `${lead} book ${event} tomorrow.`),
    ...['see', 'watch'].map(verb => `${lead} ${verb} a demo tomorrow.`),
    ...['set up', 'schedule', 'book', 'arrange'].map(verb => `${lead} ${verb} a demo.`),
    ...['with Teams', 'to Slack'].map(tool => `${lead} connect ${tool} tomorrow.`),
  ]),
  ...unscheduled.flatMap(when => [
    `We'll walk you through the checklist ${when}.`,
    `I'll show you the numbers ${when}.`,
    `Meet our team ${when}.`,
    `Could we connect ${when}?`,
    `Would you like a discussion ${when}?`,
    `Let's arrange a demo ${when}.`,
  ]),
  'Would an intro with our team help?',
  'Could we have a walkthrough with our engineer?',
  'Can we talk to our specialist tomorrow?',
  "Let's meet our manager on Monday.",
  'Could we call our sales team on Friday?',
  'Can we connect by phone?',
  'Could we arrange our demo to discuss next steps?',
  'Can we set up a demo with our product team next week?',
  'Can we schedule a demo over Zoom?',
  'Want to set up a demo later?',
  'Let us know if you would like to connect via Teams.',
  'Can our team give you the call tomorrow?',
  'Are you open to an intro next?',
  'Would you like a walkthrough via Teams?',
  'Should we connect?',
  'Should we call our lead?',
  'Would the call with me work next week?',
  'Is our intro call possible tomorrow?',
  'Could we set up the demo with us?',
  'Can we schedule a demo with your team?',
  'Can we find 30 minutes next week?',
  'Feel free to book time on my calendar.',
  'Please spare ten minutes for us.',
  'Want to book time with our team?',
  'Can we take ten minutes to read this?',
  'Can I give you a call summary tomorrow?',
  'Can our team give you a demo account next month?',
  'Let me know if you would like to chat with your boss.',
  "We'd like to invite you to the demo on Tuesday.",
  'Call me when the job finishes.',
  'Got ten minutes for the meeting notes?',
  'Are you open to an intro paragraph?',
]

export const boundaryContact = [
  ...[...inclusive, ...preference].map(viaZoom),
  ...preference.flatMap(bookExisting),
  'Shall we connect tomorrow via Teams?',
  'Can you connect with us via Zoom tomorrow?',
  'Are you interested in the meeting tomorrow?',
  ...scheduled.flatMap(when => [
    `I'll show you the dashboard ${when}.`,
    `Can we connect ${when}?`,
    `Meet our team ${when}.`,
    `Would you like a walkthrough ${when}?`,
    `Let's arrange a demo ${when}.`,
  ]),
  'Can you connect with me?',
  'Connect with us.',
  'Shall we meet our team over coffee?',
  'Meet our team to discuss next steps.',
  'Would an intro meeting be helpful?',
  'Would you like a discussion with me?',
  'Could we have a walkthrough on a call?',
  'Would you like a discussion over a video call?',
  'Can you spare an hour with me?',
  'Could we book time for a call?',
  'Can I give you a short video call on Friday?',
  'Let us know if you would like to meet tomorrow.',
  'Are you interested in a meeting this Monday?',
  'Can our team invite you to a chat?',
  'Would you be open to a walkthrough chat?',
  'Can you take ten minutes with us?',
  'Would you have time for a call?',
  'Book a demo with our team.',
  'Can we schedule a demo to go over this?',
  'Can I give you a call tomorrow?',
  'Happy to jump on a call whenever suits you.',
  "I'd like to set up a call with you and your team.",
  "Let me know if you'd like to chat.",
  'Can our team give you a demo next week?',
  "We'd like to invite you to a short demo.",
  'Call me when you have a minute.',
  'Got 10 minutes for a call?',
  'Are you open to a quick intro call next week?',
]
