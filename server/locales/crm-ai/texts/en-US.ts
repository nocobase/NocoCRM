// The words the CRM's AI work puts in front of people or of the model, in
// English: the shape every language's file follows (texts/index.ts), each
// picked by the AI language setting. {{name}} marks a value filled in.

export const enUS = {
  // What an opportunity is called when it is saved without a name, after
  // its company's name, as the forms and the conversion dialog suggest
  // (client/locales/crm, opportunitySuffix).
  opportunitySuffix: ' opportunity',
  // The headings of a planned task's description, by part (plan.ts).
  planHeadings: {
    prep: 'To prepare',
    questions: 'To ask',
    email: 'Email draft',
  },
  // The names of the values a record carries, as the model reads and
  // repeats them (approval review, task preparation, opportunity
  // follow-up); the interface's own names for them.
  stageNames: {
    contact: 'Initial contact',
    qualification: 'Qualification',
    validation: 'Validation',
    proposal: 'Proposal',
    negotiation: 'Negotiation',
    contract: 'Contract',
    won: 'Won',
    lost: 'Lost',
    paused: 'Paused',
  },
  topicNames: {
    discount: 'Discount',
    paymentTerms: 'Payment terms',
    contractTerms: 'Contract terms',
    commitment: 'Business commitment',
    other: 'Other',
  },
  statusNames: {
    draft: 'Draft',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
  },
  roleNames: {
    decisionMaker: 'Decision maker',
    champion: 'Champion',
    evaluator: 'Evaluator',
    influencer: 'Influencer',
    user: 'End user',
    blocker: 'Blocker',
    other: 'Other',
  },
  // The opportunity follow-up (opportunity-evaluation.ts).
  dealWords: {
    // What the model writes in `changes` when nothing changed, and for a
    // side that has nothing.
    noChange: 'No change',
    none: 'None',
    // After a term the code found beyond the standard with no approval
    // covering it, as the description of the approval it proposes.
    termNeedsApproval:
      '. Beyond the approval standards: do not promise it before it is approved.',
    // The task planned after a pause (to resume) or a loss (to revisit),
    // after the deal's name.
    resume: 'resume',
    revisit: 'revisit',
  },
  // The lead follow-up (lead-evaluation.ts).
  leadWords: {
    // The review task a nurtured lead gets, after the company name.
    nurtureReview: 'nurture review',
    // A task's name where the model left its reference (A1…) in a text.
    taskNameQuote: '“{{name}}”',
    // What `changes` says when nothing changed.
    noChange: 'No change',
    // A side of a change that had or has no value.
    none: 'None',
    // An example of an edition's name.
    editionExample: 'Professional',
    // How a suggested value names the CRM material it came from.
    originalMessage: 'original message',
    comment: 'comment',
  },
  // The headings of a task's result as the AI writes it up (feedback.ts).
  feedbackHeadings: {
    feedback: 'Their feedback',
    facts: 'Facts confirmed',
    agreed: 'Agreed',
    next: 'Next steps',
  },
  // The AI's proposal for merging two leads (lead-merge.ts): the names it
  // gives the two, which the model reuses in what it writes.
  mergeLabels: {
    callIt: 'Refer to as',
    unsaved: 'the newly organised lead',
    thisLead: 'this lead',
    otherLead: 'the other lead',
    unsavedSummary:
      'Just organised by the AI from text a salesperson pasted; not yet saved as a lead, with no tasks or comments',
    // A lead named by the day it was created: {{day}} as YYYY-MM-DD,
    // {{year}}, {{month}} and {{date}} as numbers.
    createdOn: 'the lead created on {{day}}',
    // A saved lead's dates and how much history it has.
    leadSummary:
      'Created {{created}}, updated {{updated}}; {{tasks}} tasks, {{comments}} comments',
  },
  // The CRM's daily checks as the scheduled tasks page shows them: the
  // target's label and description, and the schedule's title and
  // description (CrmProvider).
  schedules: {
    leadTarget: 'Lead signal check',
    leadTargetDescription:
      'The AI follows up leads left uncontacted, gone quiet or due for a nurture review',
    leadTitle: 'Daily lead check',
    leadDescription:
      "Every day, the open leads are checked: a new lead left uncontacted, a working one gone quiet, a nurtured one due for review (the days are the CRM settings' reminders). The AI follows each up once, and the result waits on its owner.",
    dealTarget: 'Opportunity signal check',
    dealTargetDescription:
      'The AI follows up opportunities gone quiet, near or past their expected close date, or due to resume',
    dealTitle: 'Daily opportunity check',
    dealDescription:
      "Every day, the open opportunities are checked: one gone quiet, one whose expected close date is near or past, a paused one due to resume (the days are the CRM settings' reminders). The AI follows each up once, and the result waits on its owner.",
    fileTarget: 'Attachment cleanup',
    fileTargetDescription:
      'Deletes the attachments no record or comment uses any more',
    fileTitle: 'Daily attachment cleanup',
    fileDescription:
      'Every day, the attachments are checked: a file no record lists among its attachments and no comment carries is deleted from the system, its stored file included, 7 days after it was first found unused and once it is 7 days old. One used again meanwhile is kept.',
    searchTarget: 'Search answer cleanup',
    searchTargetDescription:
      'Deletes the conversations asked from the global search that nobody went on with and were left behind',
    searchTitle: 'Daily search answer cleanup',
    searchDescription:
      'An answer asked from the global search shows only in the search dialog and is deleted when it is left, kept as a conversation only when the person goes on asking. Every day, those left behind (a window closed on one) an hour or more are deleted.',
    taskTarget: 'Task preparation',
    taskTargetDescription: "The AI prepares the day's timed tasks",
    taskTitle: 'Daily task preparation',
    taskDescription:
      "Every morning, each task still ahead today that has a time of day and concerns a lead, an opportunity or a company is prepared once: its aim, where things stand, the people on the other side, recent news, the questions to ask, what to bring, the risks and the points to cover. Only the task's owner and participants see it.",
    signalTarget: 'Company signals',
    signalTargetDescription:
      'The AI looks on the web for what happened to the companies you sell to: funding, hiring, executives, major business news and risks',
    signalTitle: 'Daily company signal check',
    signalDescription:
      "Every morning, the companies with an open deal or marked as watched are looked up on the web, each at most once a week and at most 20 a pass. Each signal found is kept on the company with its sources, and its owner and its open deals' owners are told. Needs a model that can search the web.",
  },
  // The business guidance shipped with the CRM (guidance.ts), until an
  // administrator writes over it: the company's profile for them to fill
  // in, then the follow-up rules and the record boundaries every
  // deployment shares. The profile's first item is the company's name,
  // headed `- {{companyLabel}}:` with a placeholder in brackets, which the
  // lead research reads (guidanceCompany). {{uncontacted}}, {{stale}} and
  // {{closing}} are the reminders' days.
  guidance: {
    companyLabel: 'Company',
    profile: `# Company profile
- Company: (fill in)
- Products and services: (fill in what you sell and what it solves for customers)
- Editions and prices: (fill in the editions and prices that may be quoted to customers; the AI quotes no price that is not written here)
- Target customers: (fill in the industries, sizes and situations that fit best)
- Typical decision roles: (for example the head of IT, the business owner, procurement and legal)`,
    followUp: `# Follow-up and approvals
- The conditions for moving an opportunity to each stage are in the opportunity follow-up skill; without enough evidence the stage does not move, and the next step is a task that gets the evidence.
- A new lead not contacted for more than {{uncontacted}} days: suggest creating a first-contact task.
- A lead or opportunity with no contact (no task done, comment or mail) for more than {{stale}} days: suggest scheduling the next conversation.
- An expected close date within {{closing}} days while the opportunity is still open: suggest confirming progress or moving the date.
- When a customer asks for conditions beyond the approval standards (see the opportunity follow-up and approval review skills), suggest submitting an approval, and promise the customer nothing until it is approved.
- Task titles: what to do, without the company's name (the task is linked to its record, which shows beside it), e.g. "Solution demo".
- What was discussed is written as a comment, and a task's result when it is done: the key points in the customer's own words and the facts confirmed; inferences are marked separately; it ends with the next step and who owns it.`,
    boundaries: `# Record boundaries
- Do not guess the budget, the decision maker, competitors or the project's progress; an inference must be marked "Assumption", with its basis stated.
- Do not quote prices the company profile does not list, and do not promise features or release dates that do not exist yet.
- Opportunity names: the product or service the customer wants, with its edition where there is one; amounts follow the prices in the company profile, and stay empty where it lists none.
- Every create, update, delete, lead conversion and approval action waits for the user's confirmation.`,
  },
};

// Every language's file has exactly this shape, its own words in it.
type Shape<T> = T extends string ? string : { [K in keyof T]: Shape<T[K]> };
export type AiTexts = Shape<typeof enUS>;
