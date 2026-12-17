---
function: Approvals
---

```json
[
  {
    "key": "approvals.discard",
    "title": "Discard a draft approval",
    "expected": "The draft disappears from the applicant’s list."
  },
  {
    "key": "approvals.draft",
    "title": "Draft a request for an exception",
    "expected": "A new draft appears under the applicant's approvals."
  },
  {
    "key": "approvals.submit",
    "title": "Submit an approval request",
    "expected": "The request is pending with the selected approver."
  },
  {
    "key": "approvals.withdraw",
    "title": "Withdraw a pending request",
    "expected": "The request is available to the applicant for revision."
  },
  {
    "key": "approvals.resubmit",
    "title": "Resubmit a revised request",
    "expected": "The revised request is pending again."
  },
  {
    "key": "approvals.reject",
    "title": "Decline a pending request",
    "expected": "The request shows the rejection and the approver's comment."
  },
  {
    "key": "approvals.review",
    "title": "Use a suggested approval decision",
    "expected": "The approved recommendation is reflected in the request's decision."
  },
  {
    "key": "approvals.delete",
    "title": "Delete a decided request as an administrator",
    "expected": "The decided request disappears from the approval list."
  },
  {
    "key": "approvals-approver-decides",
    "title": "Only the named approver approves a pending request",
    "expected": "The named approver sees Approve and Reject on the pending approval and approving it shows the approval as approved; the applicant sees only Withdraw, and another sales manager sees neither action.",
    "permission": true
  },
  {
    "key": "approvals-draft-locked",
    "title": "Protect an approval from edits after submission",
    "expected": "An applicant can edit a draft. After submission, the applicant can no longer edit or delete the pending request.",
    "permission": true
  },
  {
    "key": "approvals-review-private",
    "title": "An approval's AI review is shown only to its approver",
    "expected": "The approver sees the AI review on the approval's page; the applicant and other users opening the same approval do not see the review.",
    "permission": true
  },
  {
    "key": "approvals.approver-inline",
    "title": "Change a draft approval's approver on its page",
    "expected": "The approver list offers only colleagues who may approve, and the page shows the chosen approver."
  },
  {
    "key": "approvals.delete-refused",
    "title": "Delete an approval when the server refuses",
    "expected": "The delete confirmation stays open and says why, and the approval remains."
  }
]
```
