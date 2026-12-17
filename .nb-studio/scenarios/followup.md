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
    "key": "followup.enrich",
    "title": "Accept selected lead details",
    "expected": "Only the selected suggested fields change on the lead."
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
    "key": "followup.fields",
    "title": "Accept selected deal details",
    "expected": "The saved opportunity contains the accepted field values."
  },
  {
    "key": "followup.approval",
    "title": "Request exceptions suggested for a deal",
    "expected": "The selected approvals appear as submitted requests for the opportunity."
  }
]
```
