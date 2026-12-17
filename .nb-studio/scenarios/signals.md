---
function: Company signals
---

```json
[
  {
    "key": "signals.watch",
    "title": "Monitor a company without an open deal",
    "expected": "The company shows Watching after reopening."
  },
  {
    "key": "signals.restore",
    "title": "Restore a dismissed signal",
    "expected": "The restored signal returns to the active list."
  },
  {
    "key": "signals.check",
    "title": "Request fresh company news",
    "expected": "The check history records the outcome for the requested company."
  },
  {
    "key": "signals.source",
    "title": "Inspect the source of a company signal",
    "expected": "The full signal shows the supporting source links."
  },
  {
    "key": "signals-dismiss-needs-edit",
    "title": "A representative dismisses a signal only on a company they may edit",
    "expected": "A dismissed signal leaves the company's active signal card. A representative without editing rights cannot dismiss the signal.",
    "permission": true
  }
]
```
