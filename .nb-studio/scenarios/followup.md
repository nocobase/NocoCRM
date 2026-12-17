---
function: AI follow-up
---

```json
[
  {
    "key": "followup.lead",
    "title": "Evaluate a new lead",
    "expected": "A recommendation waits for a decision on the lead."
  },
  {
    "key": "followup.lead-rerun",
    "title": "Ask the assistant to rerun a lead follow-up while the first is running",
    "expected": "Only the new recommendation awaits a decision. The earlier card stays superseded, and the conversation shows no success or failure message for it."
  },
  {
    "key": "followup.enrich",
    "title": "Accept selected lead details",
    "expected": "Only the selected details change on the lead. Industry, employee count, and source suggestions include valid custom options and exclude values outside the current lists."
  },
  {
    "key": "followup.decline",
    "title": "Set aside a lead recommendation",
    "expected": "The recommendation closes without applying the proposed change."
  },
  {
    "key": "followup.revise",
    "title": "Ask for an email follow-up instead",
    "expected": "The new suggestion offers an email in place of the earlier action."
  },
  {
    "key": "followup.deal",
    "title": "Apply a recommended deal advance",
    "expected": "The opportunity moves to the accepted stage."
  },
  {
    "key": "followup.deal-rerun",
    "title": "Ask the assistant to rerun an opportunity follow-up while the first is running",
    "expected": "Only the new recommendation awaits a decision. The earlier card stays superseded, and the conversation shows no success or failure message for it."
  },
  {
    "key": "followup.fields",
    "title": "Accept selected deal details",
    "expected": "The saved opportunity contains the selected values. Currency, business type, and source suggestions include valid custom options and exclude values outside the current lists."
  },
  {
    "key": "followup.deal-company",
    "title": "Accept an opportunity recommendation that includes company details",
    "permission": true,
    "expected": "An opportunity editor can accept the recommendation even when the company or a selected field is read-only. The company stays unchanged in that case. With write access, the selected company details are saved, including valid custom industry and employee count options."
  },
  {
    "key": "followup.approval",
    "title": "Request exceptions suggested for a deal",
    "expected": "The selected approvals appear as submitted requests for the opportunity."
  }
]
```
