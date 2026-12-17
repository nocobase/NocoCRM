---
function: Duplicate leads
---

```json
[
  {
    "key": "lead-merge.detect",
    "title": "Find possible duplicates before converting a lead",
    "expected": "Matching companies, contacts and open deals appear for review."
  },
  {
    "key": "lead-merge.suggest",
    "title": "Ask for a merge recommendation",
    "expected": "The proposal shows field choices before either record changes."
  },
  {
    "key": "lead-merge.incoming",
    "title": "Combine a new inquiry with an existing lead",
    "expected": "The selected values appear on the existing lead without a second record."
  },
  {
    "key": "lead-merge-needs-edit",
    "title": "A representative merges duplicate leads only when they may edit them",
    "expected": "A sales representative merges two duplicate leads they own into one; when the duplicate belongs to a colleague, merging is not offered or is refused and both leads stay; a sales manager can merge them.",
    "permission": true
  }
]
```
