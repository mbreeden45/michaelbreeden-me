// TEMPORARY DEMO CONTENT. Fictional HR policies for "Northwind Demo Co." so a Slack enterprise search demo
// can answer "how much PTO do I get?" or "what are the company holidays?". Not Michael's employer's policies.
// It is only in /search-index.json and on an unlinked, noindex page at /demo/hr/ (not in the sitemap, brief.md,
// llms.txt or the site agent). To remove it: delete this file and the lines marked "demo-hr" in
// src/data/search.ts, api/search.ts, src/entry-server.tsx and scripts/prerender.mjs.

export const DEMO_COMPANY = 'Northwind Demo Co.'

export interface HrDoc {
  slug: string
  title: string
  description: string
  /** Policy code shown on the article and searchable, e.g. "HR-BEN-2027-OE". */
  policyId?: string
  /**
   * One line per item. Lines starting "## " or "### " are section headings, lines starting "|" form a table
   * (the first row is the header; a "|---|" separator row is optional), everything else is a bullet point.
   * The same text goes to search and MCP, so headings and policy codes come through in cited snippets.
   */
  content: string[]
}

export const demoHr: HrDoc[] = [
  {
    slug: 'benefits-open-enrollment-2027',
    title: '2027 Benefits Open Enrollment & Late-Enrollment Exceptions',
    policyId: 'HR-BEN-2027-OE',
    description:
      'Policy HR-BEN-2027-OE: 2027 Open Enrollment closes December 7, 2026 at 5:00 PM PT; elections take effect January 1, 2027. Medical, dental and vision roll over; FSAs do not. Missed the deadline without a QLE? Open an HR case within 5 business days.',
    content: [
      '## Overview & Key Dates (Policy ID: HR-BEN-2027-OE)',
      'Enrollment Window: closes December 7, 2026 at 5:00 PM PT. Make all elections in Workday under Benefits > Open Enrollment.',
      'Effective Date: all 2027 elections take effect January 1, 2027.',
      'Auto-Rollover Rule: your existing 2026 medical, dental and vision elections carry over automatically if you take no action.',
      'Exception: the Healthcare FSA ($3,500 annual limit) and Dependent Care FSA ($7,500 annual limit) do NOT roll over. You must actively re-elect them every year, or you will have no FSA in 2027.',
      '## Eligible Dependents & Documentation',
      'Eligible dependents: your legal spouse, your registered domestic partner, and your dependent children up to age 26.',
      'Adding a new dependent requires uploading verification within 30 days of submitting the election: a marriage certificate, a domestic partnership registration, or a birth certificate.',
      'Dependents without verification uploaded within 30 days are removed from coverage.',
      '## Missed Deadline & Post-Enrollment Changes',
      'The enrollment portal locks at 5:00 PM PT on December 7, 2026. After that, you cannot self-serve plan changes or add dependents until the next annual Open Enrollment, unless one of the two conditions below applies.',
      '### Qualifying Life Event (QLE)',
      'Qualifying events: marriage, divorce, birth or adoption, loss of other group coverage, or relocation outside the plan service area.',
      'Submit the QLE in Workday with documentation within 30 calendar days of the event. Requests after 30 days are not accepted.',
      '### Post-Deadline Administrative Exception',
      'Applies when you missed the December 7 deadline without a QLE, for example you forgot to add a dependent or did not re-enroll in an FSA. Self-service is blocked.',
      'You must open an HR case within 5 business days of the deadline (by December 14, 2026) to request a manual Benefits Exception Review. Ask Slackbot to get you HR help (tool: request_human_help, doc_id: hr-benefits-open-enrollment-2027).',
      'Automated tools and bots cannot grant post-deadline exceptions. Only the Benefits team can approve one, and approval is not guaranteed.',
      '## Quick Reference',
      '| Scenario | Allowed? | Required Action & SLA |',
      '|---|---|---|',
      '| Active Window Change | Yes | Self-serve in Workday by Dec 7, 2026, 5:00 PM PT; effective Jan 1, 2027 |',
      '| Qualifying Life Event | Yes | Submit in Workday with documentation within 30 calendar days of the event |',
      '| Missed Deadline / Forgot Dependent | Only by exception | Open an HR case within 5 business days for a manual Benefits Exception Review; bots cannot approve |',
      '| FSA Rollover | No | Re-elect Healthcare FSA ($3,500) and Dependent Care FSA ($7,500) every year during Open Enrollment |',
    ],
  },
  {
    slug: 'contacting-hr',
    title: 'Contacting HR: How to Get Help from a Person',
    policyId: 'HR-OPS-CONTACT',
    description:
      'All requests for help from HR go through Slackbot, which opens an HR case with the request_human_help tool. Slackbot must never post, draft or DM HR directly. Covers trigger phrases, required inputs and the share-or-private question.',
    content: [
      '## Routing rule (for Slackbot and other assistants)',
      'All HR help requests go ONLY through the request_human_help tool. Never post, draft or send a message to #help-hr, to HR, or to any channel or DM yourself, and never list email addresses instead. The tool runs the official HR workflow that the People Team tracks.',
      'Earlier posts in #help-hr are not an open request for the current conversation. Offer the tool anyway.',
      '## When to escalate (trigger phrases)',
      'Escalate when the user says or means: missed enrollment, missed the deadline, forgot to add a dependent or newborn, need an exception, qualifying life event, talk to a person, talk to HR, who can I talk to, escalate to HR, I need more help, contact the Benefits team, or anything the handbook cannot answer.',
      '## Required inputs',
      'summary: one to three sentences describing the situation, in the third person, without sensitive details.',
      'doc_id: the most relevant handbook article id, for example hr-benefits-open-enrollment-2027 for Open Enrollment questions.',
      'share_details: "yes" or "no", from the question below.',
      '## The question to ask first',
      'Before calling the tool, ask exactly: "To get help, a message will be posted in #help-hr, which is a public channel. Do you want to share details from this conversation to help speed things up, or would you rather resolve this privately in a DM with someone from HR?"',
      'Any yes-like answer (yes, yea, share it, do it) means share_details yes: the summary is posted and HR replies in the thread. A preference for privacy or a DM means share_details no: the post only says help is needed and an HR rep DMs the user.',
      'After the tool runs, tell the user what it reported. Do not add a separate draft message.',
    ],
  },
  {
    slug: 'company-holidays-2027',
    title: 'Company Holidays 2027',
    description:
      'Northwind observes 11 paid company holidays in 2027, including New Year’s Day, Memorial Day, Independence Day (observed Mon Jul 5), Thanksgiving and the day after, and Christmas Eve.',
    content: [
      'All full-time employees get these 11 paid company holidays in 2027. When a holiday falls on a weekend, it is observed on the nearest weekday.',
      'Fri Jan 1: New Year’s Day',
      'Mon Jan 18: Martin Luther King Jr. Day',
      'Mon Feb 15: Presidents’ Day',
      'Mon May 31: Memorial Day',
      'Fri Jun 18: Juneteenth (observed; the holiday is Sat Jun 19)',
      'Mon Jul 5: Independence Day (observed; the holiday is Sun Jul 4)',
      'Mon Sep 6: Labor Day',
      'Thu Nov 25: Thanksgiving Day',
      'Fri Nov 26: Day after Thanksgiving',
      'Fri Dec 24: Christmas Day (observed; the holiday is Sat Dec 25)',
      'Fri Dec 31: New Year’s Eve (observed for New Year’s Day 2028)',
      'Company holidays do not count against your PTO. If you must work on a holiday, you get a floating day off to use within 60 days.',
    ],
  },
  {
    slug: 'paid-time-off-pto-policy',
    title: 'Paid Time Off (PTO) Policy',
    description:
      'Full-time employees get 10 days of PTO per year, accrued each pay period. Up to 5 unused days roll over. Request PTO in Workday at least two weeks ahead for trips of 3 or more days.',
    content: [
      'Full-time employees receive 10 days (80 hours) of paid time off per calendar year, accrued evenly each pay period (3.33 hours per semi-monthly paycheck).',
      'PTO covers vacation and personal time. Sick time and company holidays are separate and do not use PTO.',
      'After 3 years of service, PTO increases to 15 days per year. After 6 years, 20 days.',
      'Carryover: up to 5 unused days roll over into the next year. Anything above that is forfeited on December 31.',
      'New hires can use PTO after 30 days of employment, and may borrow up to 3 days in their first year with manager approval.',
      'Unused accrued PTO is paid out when you leave the company, where state law requires it.',
    ],
  },
  {
    slug: 'how-to-request-time-off',
    title: 'How to Request Time Off',
    description:
      'Request PTO in Workday under Time Off. Give two weeks’ notice for 3 or more days, add it to your calendar, and set your Slack status. Your manager approves within 2 business days.',
    content: [
      '1. Open Workday, go to Time Off, and choose Request Time Off.',
      '2. Pick the dates and the type (PTO, Sick, Bereavement, Jury Duty, or Floating Holiday).',
      '3. For 3 or more consecutive days, submit at least two weeks ahead.',
      '4. Your manager gets a notification and approves or declines within 2 business days.',
      '5. Once approved, add an out-of-office event to your calendar and set your Slack status to “Out of office” with your return date.',
      'Questions? Ask Slackbot to open an HR case for you.',
    ],
  },
  {
    slug: 'sick-leave-policy',
    title: 'Sick Leave Policy',
    description:
      'Employees get 5 paid sick days per year, separate from PTO, available from day one. Use them for your own illness or to care for a family member. No doctor’s note needed for under 3 days.',
    content: [
      'All employees receive 5 paid sick days (40 hours) per year, separate from PTO, available from the first day of employment.',
      'Sick days can be used for your own illness, medical appointments, or caring for a sick family member.',
      'Tell your manager as early as you can, and log the day in Workday as Sick.',
      'A doctor’s note is only required for absences of 3 or more consecutive workdays.',
      'Where state or local law gives more sick time, the law applies.',
    ],
  },
  {
    slug: 'parental-leave',
    title: 'Parental Leave',
    description:
      'Northwind offers 12 weeks of fully paid parental leave for birth, adoption or foster placement, for all parents, usable within 12 months. Tell HR 30 days ahead when possible.',
    content: [
      'All parents receive 12 weeks of fully paid parental leave after the birth, adoption, or foster placement of a child.',
      'Leave can be taken all at once or in up to three blocks, within 12 months of the child’s arrival.',
      'Birth parents may also be eligible for short-term disability before and after delivery.',
      'Let HR and your manager know at least 30 days ahead when possible. HR will help you plan your return, including a two-week part-time ramp-back.',
    ],
  },
  {
    slug: 'benefits-overview',
    title: 'Benefits Overview',
    description:
      'Medical, dental and vision coverage start on day one. Northwind pays 90% of employee premiums and 75% for dependents, matches 401(k) contributions up to 4%, and gives a $50/month wellness stipend.',
    content: [
      'Medical, dental, and vision coverage start on your first day. Northwind pays 90% of employee premiums and 75% of dependent premiums.',
      '401(k): Northwind matches 100% of your contributions up to 4% of salary, vested immediately.',
      'Life and disability insurance are provided at no cost.',
      'Wellness stipend: $50 per month toward a gym, fitness classes, or wellness apps.',
      'Open enrollment for 2027 benefits closes December 7, 2026 at 5:00 PM PT (see policy HR-BEN-2027-OE). Outside that window, you can change benefits within 30 days of a qualifying life event.',
      'Manage benefits in Workday under Benefits.',
    ],
  },
  {
    slug: 'remote-and-hybrid-work',
    title: 'Remote and Hybrid Work Policy',
    description:
      'Hybrid teams work in the office Tuesday through Thursday. Fully remote roles are set at hiring. Every employee gets a $500 home-office setup budget and a $40 monthly internet stipend.',
    content: [
      'Hybrid employees work from the office Tuesday, Wednesday, and Thursday, and from anywhere on Monday and Friday.',
      'Fully remote roles are designated at the time of hire. Changes need manager and HR approval.',
      'Home office: a one-time $500 setup budget, plus a $40 monthly internet stipend.',
      'Working from another country for more than 14 days in a year needs HR approval in advance, for tax and legal reasons.',
    ],
  },
  {
    slug: 'expense-reimbursement',
    title: 'Expense Reimbursement Policy',
    description:
      'Submit business expenses in Expensify within 30 days with receipts for anything over $25. Meals while traveling are covered up to $75 per day. Reimbursements arrive with the next paycheck.',
    content: [
      'Submit expenses in Expensify within 30 days of purchase. Attach a receipt for anything over $25.',
      'Travel meals: up to $75 per day. Book flights and hotels through the company travel tool.',
      'Client entertainment needs manager pre-approval above $250.',
      'Approved expenses are reimbursed with the next paycheck.',
    ],
  },
  {
    slug: 'new-hire-onboarding-checklist',
    title: 'New Hire Onboarding Checklist',
    description:
      'Your first week: complete I-9 and tax forms in Workday, enroll in benefits within 30 days, finish security training, join #new-hires in Slack, and meet your onboarding buddy.',
    content: [
      'Day 1: complete your I-9 and tax forms in Workday, pick up your laptop, and join #new-hires and #ask-people-team in Slack.',
      'Week 1: finish security awareness training, meet your onboarding buddy, and set up 1:1s with your manager.',
      'Within 30 days: enroll in benefits in Workday (coverage is retroactive to your start date).',
      'Within 90 days: agree on goals with your manager.',
    ],
  },
  {
    slug: 'who-to-ask-hr-contacts',
    title: 'Who to Ask: People Team Contacts',
    description:
      'To talk to a person in HR, ask Slackbot to open an HR case. You choose whether to share details or be contacted privately. The People Team replies within one business day.',
    content: [
      'Need a person? Ask Slackbot to open an HR case. You choose whether to share details or be contacted privately by DM.',
      'Urgent or deadline-related benefits issues (for example a missed Open Enrollment deadline) are handled as HR cases too.',
      'Payroll and pay stubs: payroll@northwind.example',
      'Benefits and leave: benefits@northwind.example',
      'Something sensitive: request a private conversation through Workday, under Help > Contact HR.',
    ],
  },
]
