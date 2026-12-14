import { HEADINGS, runChecks } from '../src/lib/checks.ts'
import type { Case } from '../src/lib/types.ts'
import { reference } from './editor-cases.ts'

// A separate evaluation written after the rule was frozen. Keep misses in
// the denominator. These are not templates for the generated test matrix.
export const invitations = [
  'Can we set up a discovery call later this month?',
  'Could I take ten minutes of your time before Friday?',
  'Are you free for coffee at the conference?',
  'Shall we meet by the registration desk after lunch?',
  'When would be a good time for a quick chat?',
  'Would you join our product team for a live demo?',
  'Let us find a time that works for your security lead.',
  'Could your team spare half an hour tomorrow?',
  'Is a private consultation possible before launch?',
  'Please get in touch with our solutions team.',
  'Can you put a check-in on the calendar for next week?',
  'How about a conversation with an engineer?',
  'Let’s catch up over lunch on Thursday.',
  'Would a twenty-minute discussion this afternoon work for you?',
  'I would love to talk through your draft in person.',
  'Drop me a line when you have a moment.',
  'Book your complimentary consultation today.',
  'Any interest in a quick video call?',
  'Do you have time to compare notes on Monday morning?',
  'Schedule a live walkthrough at your convenience.',
  'Please send three dates for a follow-up meeting.',
  'We can arrange a short demo after the workshop.',
  'Are you available to meet our technical lead in London?',
  'Could we go through the costs together over Zoom?',
  'Grab a spot on my calendar this week.',
  'What about getting together before the trade show?',
  'Would you be willing to speak with a reference customer?',
  'May we call you once the pilot ends?',
  'Take a look at my diary and pick a slot.',
  'Let’s spend a few minutes comparing the options.',
  'Can I offer a one-on-one discussion with a specialist?',
  'We would be happy to host a small group session.',
  'Could you join a conversation about budget and timing?',
  'The next step for your department is an introductory call.',
  'Please pencil us in for a chat during your visit.',
  'Want to hop on a call?',
  'Would a live demo of the approval process be helpful?',
  'Can we find a date to get together in person?',
  'Give our office a ring on Friday.',
  'Are you open to a technical discussion after the holidays?',
  'I’m happy to meet you at your office.',
  'Is it possible to connect tomorrow morning?',
  'Could we reserve a little time for introductions?',
  'Join the team for an informal chat after the panel.',
  'Please call me back when you finish reading.',
  'Can we discuss these findings with your colleagues?',
  'Should we set aside ten minutes before your next appointment?',
  'Shall we run a workshop for your team?',
  'Would you like a personal tour of the dashboard?',
  'Could we have a one-to-one consultation on Tuesday?',
]

export function scoreInvitations(c: Case) {
  const missed = invitations.filter((ask) => {
    const draft = reference.replace(HEADINGS[2], ask + '\n' + HEADINGS[2])
    return runChecks(c, draft).find((r) => r.id === 'meeting')!.pass
  })
  console.log('Held-out invitations caught: ' + (invitations.length - missed.length) + '/' + invitations.length)
  for (const ask of missed) console.log('  Missed: ' + ask)
  return missed
}
