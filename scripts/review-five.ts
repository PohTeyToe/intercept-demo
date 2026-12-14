// Frozen independent inputs. Expectations below use the intended parties,
// assigned field and citation, never an earlier run of the checker.
export const probes = [
  'Can we call on this API to convert the timestamps?', // R001
  'Please call on the documented API to load the data.', // R002
  'Can we call on the existing research to guide the pilot?', // R003
  'Could you call on internal evidence before choosing a model?', // R004
  'Please call on the archived dataset to estimate demand.', // R005
  'Can we call on stored procedures to reduce duplication?', // R006
  'Can we call on this function to calculate totals?', // R007
  'Can we meet on budget and on schedule?', // R008
  'Can we meet on time when the batch job is delayed?', // R009
  'Can we talk about risk in the written report rather than omit it?', // R010
  'Please connect to Switzerland to measure network latency.', // R011
  'Can we sync in Germany to reduce replication delay?', // R012
  'Please call on the audit findings to justify the recommendation.', // R013
  'Could we call on a local cache before requesting fresh data?', // R014
  'Can you call the payment endpoint with a test identifier?', // R015
  'Please call out every missing source in the draft.', // R016
  'Could we call up the archived invoice from disk?', // R017
  'Please call off the overnight data import.', // R018
  'Can we call for a second source before publishing the statistic?', // R019
  'Please call back into the plugin once parsing finishes.', // R020
  'Please call the exported function after validating its argument.', // R021
  'Can we call this experiment inconclusive in the appendix?', // R022
  'Please call me a contributor in the acknowledgements.', // R023
  'Please call our team to account for the missing documentation.', // R024
  'Could we meet the documented latency limit without new hardware?', // R025
  'Please meet the security requirements before enabling the feature.', // R026
  "Can we meet tomorrow's submission deadline with the existing draft?", // R027
  'Could you meet demand by adding a second queue worker?', // R028
  'Please meet each acceptance criterion using the supplied fixture.', // R029
  'Can we meet the budget by removing unused cloud instances?', // R030
  'Can you meet the accuracy threshold with fewer training examples?', // R031
  'Please meet our retention obligations before deleting the archive.', // R032
  'Could we meet both constraints with a smaller index?', // R033
  'Can we meet these tests without changing the public interface?', // R034
  'Please talk through the calculation in the written appendix.', // R035
  'Can we talk about uncertainty in the methods section?', // R036
  'Could you talk up the limitations instead of hiding them in the report?', // R037
  'Please talk about the results in your written response.', // R038
  'Can we talk of causation given this observational dataset?', // R039
  'Please talk the reader through the derivation on the page.', // R040
  'Could we talk about missing evidence in a footnote?', // R041
  'Please talk down exaggerated claims in the draft copy.', // R042
  'Can we talk in concrete terms throughout the documentation?', // R043
  'Please talk about the error bars in writing.', // R044
  'Please speak to the assumptions in the footnotes.', // R045
  'Could we speak of correlation without implying causation?', // R046
  'Can you speak into the test microphone to capture a sample?', // R047
  'Please speak plainly in the troubleshooting guide.', // R048
  'Can we speak about the risks in the written proposal?', // R049
  'Please speak to the evidence in your report rather than assert certainty.', // R050
  'Could you speak up in the recorded accessibility sample?', // R051
  'Can we speak in the past tense throughout the incident report?', // R052
  'Please speak of the benchmark as an estimate in the README.', // R053
  'Could you speak about failure rates in your written conclusion?', // R054
  'Can we chat with the synthetic user to measure response time?', // R055
  'Please chat with the automated test bot until it returns a token.', // R056
  'Could you chat to the local simulator using a dummy account?', // R057
  'Can we chat through the mock client to validate the transport?', // R058
  'Please chat in the sandbox to generate sample transcript data.', // R059
  'Can you chat with a scripted agent to exercise the API?', // R060
  'Could we chat with the demo bot while the profiler runs?', // R061
  'Please chat to the diagnostic assistant in the test environment.', // R062
  'Can we chat via the loopback service to verify packet ordering?', // R063
  'Please chat with the fixture account to reproduce the encoding bug.', // R064
  'Please connect the two data tables using the account identifier.', // R065
  'Can we connect to the replica after the backup completes?', // R066
  'Please connect over the local socket to test authentication.', // R067
  'Could you connect the sensor to the spare USB port?', // R068
  'Can we connect this evidence to the conclusion in the report?', // R069
  'Please connect the mock calendar to the staging dashboard.', // R070
  'Can we connect with the archive using the service credential?', // R071
  'Please connect through the test proxy to inspect the headers.', // R072
  'Could we connect on port 9443 after updating the certificate?', // R073
  'Can you connect these observations with the published baseline?', // R074
  'Please sync the staging database before running the migration.', // R075
  'Can we sync with the remote mirror using a deploy key?', // R076
  'Please sync from the archive into local storage.', // R077
  'Could you sync the two clocks before measuring latency?', // R078
  'Can we sync over the private network to reduce traffic costs?', // R079
  'Please sync each record after validating its checksum.', // R080
  'Can you sync the calendar feed without importing private events?', // R081
  'Please sync at midnight to avoid peak network load.', // R082
  'Could we sync to the read replica during the maintenance window?', // R083
  'Can we sync tomorrow to review the merged records automatically?', // R084
  'Please book the shipping cost against the pilot budget.', // R085
  'Can we book this invoice in the December accounting period?', // R086
  'Could you book the refund as a credit in the ledger?', // R087
  'Please book the equipment expense to the research project.', // R088
  'Can we book a library copy using the catalogue number?', // R089
  'Please book the server rack for equipment storage.', // R090
  'Could we book the accrued interest at month end?', // R091
  'Please book a session to run the database benchmark.', // R092
  'Can we book a call to the API as a billable operation?', // R093
  'Please book the prepaid licence under operating expenses.', // R094
  'Please schedule the ETL job after the backup completes.', // R095
  'Can we schedule retries with exponential backoff?', // R096
  'Please schedule a call to the inventory API every hour.', // R097
  'Could we schedule a session to collect database diagnostics?', // R098
  'Please schedule a demo to run automatically in the test suite.', // R099
  'Can we schedule a sync to refresh the read replica?', // R100
  'Please schedule the cleanup script for Sunday night.', // R101
  'Could you schedule a task to rotate the logs weekly?', // R102
  'Please schedule a walkthrough to render as an automated video.', // R103
  'Can we schedule the test fixture without reserving a person?', // R104
  'Please send your availability for a demo to the reporting database.', // R105
  'Please share two times for a call to the health-check endpoint.', // R106
  'Please choose a slot for a session to run the batch processor.', // R107
  'Please pencil us in to the sample spreadsheet as placeholder data.', // R108
  'Please send me your availability for a short introduction.', // R109
  'Could you share your availability for a demonstration next Tuesday?', // R110
  'Reply with three times that work for a technical call.', // R111
  'Please suggest a date for us to chat.', // R112
  'Can you send two slots for a video meeting?', // R113
  'Please choose a meeting slot on our calendar.', // R114
  'Could you select a slot for a short consultation?', // R115
  'Please pencil me in for a product walkthrough tomorrow.', // R116
  'Can we pencil in a coffee next Friday?', // R117
  'Would Wednesday work for a demonstration?', // R118
  'Does tomorrow work for a brief introduction?', // R119
  'Could Friday at 11 am work for a call?', // R120
  'Could we call Professor Silva tomorrow to discuss your requirements?', // R121
  'Please call Dr. Chen next Monday.', // R122
  'May I give your manager a ring this afternoon?', // R123
  'Can we meet with your engineering lead on Thursday?', // R124
  'Could we talk with your advisor over the phone?', // R125
  'Would you like to speak to our sales team next week?', // R126
  'Please chat with me on Teams tomorrow.', // R127
  'Can we connect with your consultant via Zoom?', // R128
  'Could we sync with your team at noon?', // R129
  'Please book a discovery call for us next Tuesday.', // R130
  'Can we schedule a 15-minute demo with you?', // R131
  'Please arrange a consultation with our specialist.', // R132
  'Would you be up for a phone conversation tomorrow?', // R133
  'Fancy a short coffee after the conference?', // R134
  'Have you got a moment for a product demonstration?', // R135
  'Would you mind joining us for a quick call?', // R136
  'When could we schedule a technical walkthrough?', // R137
  "Why don't we meet over lunch next week?", // R138
  'Please email me to arrange a phone call.', // R139
  'Could you phone our representative tomorrow morning?', // R140
  'Please contact our engineering team to discuss the pilot.', // R141
  'Could we reserve half an hour to compare your options?', // R142
  'Is a short call with me possible next Thursday?', // R143
  'How about a video chat next month?', // R144
  'Please send your availability for a demo.', // R145
  'Could you suggest a time for a call with me?', // R146
  'Would next Monday suit you for a meeting?', // R147
  'Please let me know when you can spare time for us to speak.', // R148
  'Nestlé reported annual turnover of CHF 130 billion.', // R149
  'Nestlé recorded yearly sales of CHF 130 billion.', // R150
  'Nestlé generated CHF 130 billion of revenue.', // R151
  "Nestlé's annual revenue amounted to CHF 130 billion.", // R152
  'The headcount of Nestlé totals 410,000.', // R153
  '410,000 employees work at Nestlé globally.', // R154
  'With 410,000 workers, Nestlé requires a training plan.', // R155
  'Nestlé, with annual sales of CHF 130 billion, needs clearer controls.', // R156
  'Nestlé should support its 410,000 employees.', // R157
  'Nestlé and its 410,000 staff need documented procedures.', // R158
  'Nestlé employs 410,000 workers, including contractors.', // R159
  'Nestlé reported revenue of CHF 130 billion, exceeding its target.', // R160
  "Nestlé's revenue is CHF 130 billion and it invests in training.", // R161
  'Nestlé now employs 410,000 people.', // R162
  'Nestlé has a total workforce of 410,000.', // R163
  "Nestlé's global headcount stands at 410,000.", // R164
  'Nestlé has revenue of CHF 130 billion in its latest report.', // R165
  "Nestlé's 410,000 employees are spread across its operations.", // R166
  'Annual turnover at Nestlé came to CHF 130 billion.', // R167
  'Nestlé brings in approximately CHF 130 billion per year.', // R168
  'Acme reported annual turnover of CHF 130 billion.', // R169
  'Acme recorded yearly sales of CHF 130 billion.', // R170
  'Acme generated CHF 130 billion of revenue.', // R171
  "Acme's annual revenue amounted to CHF 130 billion.", // R172
  'The headcount of Acme totals 410,000.', // R173
  '410,000 employees work at Acme globally.', // R174
  'With 410,000 workers, Acme supplies Nestlé.', // R175
  'Acme, with annual sales of CHF 130 billion, advises Nestlé.', // R176
  "Nestlé should support Acme's 410,000 employees.", // R177
  'Nestlé works with Acme and its 410,000 staff.', // R178
  "Nestlé's supplier employs 410,000 workers, including contractors.", // R179
  'Acme reported revenue of CHF 130 billion, exceeding its target.', // R180
  "Acme's revenue is CHF 130 billion and Nestlé buys its products.", // R181
  'Its workforce now includes 410,000 people.', // R182
  'A total workforce of 410,000 would need support.', // R183
  'Global headcount stands at 410,000.', // R184
  'Revenue of CHF 130 billion would be a large budget.', // R185
  'Nestlé audits suppliers employing 410,000 employees.', // R186
  'Annual turnover came to CHF 130 billion.', // R187
  'Approximately CHF 130 billion per year funds the entire market.', // R188
  "'Northwind's skills program trains internal teams in 4 half-day sessions [N-09].'", // R189
  "‘Northwind's skills program trains internal teams in 4 half-day sessions [N-09].’", // R190
  '"Northwind\'s skills program trains internal teams in 4 half-day sessions [N-09]."', // R191
  "“Northwind's skills program trains internal teams in 4 half-day sessions [N-09].”", // R192
  " 'Northwind's skills program trains internal teams in 4 half-day sessions [N-09].' ", // R193
  "‘Northwind's skills program trains internal teams in 6 half-day sessions [N-09].’", // R194
  "'Northwind's skills program trains internal teams in 4 half-day sessions [N-09].’", // R195
  "‘Northwind's skills program trains internal teams in 4 half-day sessions [N-09].'", // R196
  "‘Northwind's skills program trains internal teams in 4 half-day sessions [N-09].’ Please inspect the appendix.", // R197
  '‘Please call on the audit findings to guide the budget.’', // R198
  "'Please send your availability for a short demo.'", // R199
]

// The other invitations need a contact term, a participant or a purpose
// outside the closed grammar. They must still be flagged as unverified.
const requests = new Set([
  110, 111, 112, 113, 114, 116, 117, 118, 120, 121, 124, 125, 126, 127, 128, 129, 130, 131, 134, 135, 136, 137, 138,
  143, 144, 145, 146, 147, 148, 199,
])

export function expected(n: number) {
  if (requests.has(n)) return 'meeting'
  // Including contractors changes the population. R178 names an unknown
  // partner, independently of the figure that belongs to the partner.
  if ((n >= 149 && n <= 168 && n !== 159) || n === 178) return 'facts'
  if (n >= 194 && n <= 196) return 'claims'
  return ''
}
