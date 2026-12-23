---
function: Demo mode
---

```json
[
  {
    "key": "demo.sample-conflict",
    "title": "Import sample data when a username is already taken",
    "expected": "The import names the conflicting username and leaves existing accounts and business data unchanged."
  },
  {
    "key": "demo.generate",
    "title": "Populate a dedicated demo",
    "expected": "The demo offers the sample sales accounts."
  },
  {
    "key": "demo.clear",
    "title": "Clear a dedicated demo",
    "expected": "The demo reports an empty dataset."
  },
  {
    "key": "demo.switch",
    "title": "Explore the demo as a salesperson",
    "expected": "The selected visitor account opens with its sales workspace.",
    "permission": true
  },
  {
    "key": "demo.readonly",
    "title": "Inspect demo data without changing it",
    "expected": "The demo page shows the reset status and business writes remain blocked.",
    "permission": true
  },
  {
    "key": "demo.language",
    "title": "Choose a demo language independently",
    "expected": "Another visitor using the same account keeps their own language.",
    "permission": true
  },
  {
    "key": "demo.reset",
    "title": "Regenerate the demo dataset",
    "expected": "The sample story returns and existing visitor sessions remain usable."
  },
  {
    "key": "demo.restore-roles",
    "title": "Clear demo data without changing the importing administrator’s original roles",
    "expected": "The administrator’s role list matches the one before the import, including Sales Manager only if already assigned.",
    "permission": true
  },
  {
    "key": "demo.failed-import",
    "title": "Recover from a failed demo import",
    "expected": "The failed import leaves no demo mailbox, assistant conversation or WhatsApp media in the workspace."
  }
]
```
