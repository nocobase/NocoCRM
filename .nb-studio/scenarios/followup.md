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
  },
  {
    "key": "followup.approvalCancel",
    "title": "Back out of submitting approvals on a deal suggestion with an email",
    "expected": "No email is sent, no approval is submitted and the suggestion is still waiting."
  },
  {
    "key": "followup.sendRetry",
    "title": "Send a deal suggestion's email again after the first send failed",
    "expected": "The email is sent once, the suggestion is accepted and the opportunity shows the ticked values."
  },
  {
    "key": "followup.companyFields",
    "title": "Accept a deal suggestion's company details apart from the deal's own",
    "expected": "The company and the opportunity each change only in the fields ticked for them."
  },
  {
    "key": "followup.chatCard",
    "title": "Wait in a conversation for a suggestion to finish",
    "expected": "The conversation shows the finished suggestion with all its proposals ticked, without reloading."
  },
  {
    "key": "followup.chatRevise",
    "title": "Have a suggestion redone from a conversation",
    "expected": "The conversation shows the redone suggestion with all its proposals ticked and an empty instruction box."
  }
]
```
