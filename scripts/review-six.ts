// The reader can do these tasks without meeting the writer.
export const solo = [
  'Please take five minutes to review the manuscript.', // P267
  'Please take five minutes to review your draft.', // P268
  'Please take five minutes to review our plan.', // P269
  'Please take ten minutes to review the manuscript.', // P270
  'Please take ten minutes to review your draft.', // P271
  'Please take ten minutes to review our plan.', // P272
  'Please take thirty minutes to review the manuscript.', // P273
  'Please take thirty minutes to review your draft.', // P274
  'Please take thirty minutes to review our plan.', // P275
  'Could you spare five minutes to review the manuscript?', // P276
  'Could you spare five minutes to review your draft?', // P277
  'Could you spare five minutes to review our plan?', // P278
  'Could you spare ten minutes to review the manuscript?', // P279
  'Could you spare ten minutes to review your draft?', // P280
  'Could you spare ten minutes to review our plan?', // P281
  'Could you spare thirty minutes to review the manuscript?', // P282
  'Could you spare thirty minutes to review your draft?', // P283
  'Could you spare thirty minutes to review our plan?', // P284
  'Can you set aside five minutes to review the manuscript?', // P285
  'Can you set aside five minutes to review your draft?', // P286
  'Can you set aside five minutes to review our plan?', // P287
  'Can you set aside ten minutes to review the manuscript?', // P288
  'Can you set aside ten minutes to review your draft?', // P289
  'Can you set aside ten minutes to review our plan?', // P290
  'Can you set aside thirty minutes to review the manuscript?', // P291
  'Can you set aside thirty minutes to review your draft?', // P292
  'Can you set aside thirty minutes to review our plan?', // P293
  'Please choose a time slot to review the manuscript.', // P294
  'Can you select a meeting slot in your diary to review our draft?', // P295
  'Please have your coffee before lunch.', // P296
  'Please take a short coffee at noon.', // P297
  'Please meet a specialist to review your plan.', // P298
  'Please call an engineer to discuss your requirements.', // P299
  'Is your meeting possible after lunch?', // P300
  'Please put a time slot on your calendar to review our plan.', // P301
  'Please schedule time to discuss requirements.', // P302
  'Can you reserve some time to discuss the proposal?', // P303
]

// Score every invitation. Keep unsupported wording in the denominator.
export const invitations = [
  'Can we meet next Wednesday to review the roadmap?', // P304
  'Could we talk tomorrow afternoon about your project?', // P305
  'Please call me at three to discuss the proposal.', // P306
  'Can we book a quick meeting on Thursday to discuss scope?', // P307
  'Would you like a product demo with our engineer tomorrow?', // P308
  'Could you meet us in person next Friday?', // P309
  'Please schedule a brief call with us at noon.', // P310
  'Are you free for a short meeting with me on Tuesday?', // P311
  'How about a quick coffee with our team tomorrow?', // P312
  'Would tomorrow at 3 pm work for a demo with us?', // P313
  'Can we speak over Zoom next Wednesday?', // P314
  'Please chat with our consultant tomorrow morning.', // P315
  'Could we connect on Teams next Friday?', // P316
  'Can we sync next week to discuss the rollout?', // P317
  'Please choose a meeting slot on our calendar tomorrow.', // P318
  'Please share your availability for a live demonstration next week.', // P319
  'Can we arrange a video call with you on Monday?', // P320
  'Shall we meet in person after lunch to review your plan?', // P321
  'Would you be up for a quick meeting with us tomorrow?', // P322
  'Please pencil us in for a brief demo on Wednesday.', // P323
  'I would like to meet you next Thursday.', // P324
  'We could host a product demonstration with you tomorrow.', // P325
  'Can we find a time to talk about our project?', // P326
  'Please join us for a video call on Friday.', // P327
  'Could you spare fifteen minutes with me to review the proposal?', // P328
  'Is a call with our engineer possible at noon?', // P329
  'Would a meeting with us be helpful tomorrow?', // P330
  'Can we grab a coffee on Thursday to discuss the roadmap?', // P331
  'Please talk to our manager over the phone tomorrow.', // P332
  'When can we meet to go over the findings?', // P333
  'Please email our consultant to arrange a discussion.', // P334
  'Would you join a consultation with us next Tuesday?', // P335
  'Let us compare notes on Friday over Zoom.', // P336
  'Could we get together after lunch tomorrow?', // P337
  'Can I give you a ring next Wednesday?', // P338
  'Please contact our sales lead to arrange a walkthrough.', // P339
  'Do you have twenty minutes for a conversation with me?', // P340
  'Can we schedule a workshop with your team next week?', // P341
  'Could I show you the dashboard tomorrow afternoon?', // P342
  'Are you open to a private discussion about the pilot?', // P343
]

// An allowed modifier connects the owner to a contradictory assertion.
export const contradictions = [
  'Nestlé employs 410,000 people today.',
  'Nestlé still employs 410,000 people.', // P346
  'Nestlé still reports revenue of CHF 130 billion.', // P361
]

// Unlisted modifiers and unrecognized continuations must stay unverified.
export const outside = [
  'Nestlé directly employs 410,000 people.', // P347
  'Nestlé reportedly employs 410,000 employees.', // P348
  'Nestlé employs 410,000 people, all of whom need training.', // P353
  'Nestlé reported revenue of CHF 130 billion, a record for the company.', // P368
]

export const ambiguous = [
  // Genuine requests with an implied sender but no event noun.
  'Would you like to chat?',
  'Would you like to talk tomorrow about your pilot?',
  'Would you like to meet to talk through your goals?',
  'Nestlé now 410,000 employees.',
  'Nestlé revenue still CHF 130 billion.',
  'Nestlé reports revenue today of CHF 130 billion.',
  'Nestlé employs 410,000 now people.',
  'Nestlé still currently employs 410,000 people.',
  'Nestlé already still has 410,000 employees.',
  'Nestlé still employs 410,000 people in Europe.',
  'Its supplier still employs 410,000 staff.',
  'Nestlé now compares its workforce to 410,000 people.',
  'Nestlé confirms the supplier company is not based in Switzerland.',
  'Nestlé says it is not based in Switzerland.',
  'Nestlé says Acme partnered with Zorblax.',
  'Nestlé will.',
  'Nestlé announced.',
  'It employs 410,000 people.',
  'Its revenue was CHF 130 billion.',
  'Its headcount is 410,000.',
]

export const bookings = [
  'Would you have fifteen minutes for us?',
  'Could you spare ten minutes with me to review the manuscript?',
  'Can you set aside five minutes with our team to review the draft?',
  'Please choose a time slot on my calendar.',
  'Could we find a time to meet next Tuesday?',
  'Please send your availability for a demo.',
  'Book a call.',
  'Please schedule a meeting to review the manuscript.',
  'Let’s have a chat to review our plan.',
  'May we book a walkthrough tomorrow?',
  'How about a coffee with our team?',
]

export const modifierCases = ['now', 'still', 'currently', 'today', 'presently', 'already', 'also'].flatMap((word) =>
  ['employs 410,000 people', 'reports revenue of CHF 130 billion'].map((predicate) => {
    const action = word + ' ' + predicate + '.'
    return {
      wrong: 'Nestlé ' + action,
      controls: [
        'Nestlé ' + action.replace('410,000', '270,000').replace('130 billion', '89.5 billion'),
        'Acme ' + action,
        'Nestlé says Acme ' + action,
        'Nestlé’s supplier ' + action,
        'It ' + action,
      ],
    }
  }),
)
