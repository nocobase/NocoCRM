---
function: Demo mode
---

```json
[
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
    "expected": "The selected visitor account opens with its sales workspace."
  },
  {
    "key": "demo.readonly",
    "title": "Inspect demo data without changing it",
    "expected": "The demo page shows the reset status and business writes remain blocked."
  },
  {
    "key": "demo.language",
    "title": "Choose a demo language independently",
    "expected": "Another visitor using the same account keeps their own language."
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
  },
  {
    "key": "demo.failed-import-retry",
    "title": "Retry a demo import right after it fails",
    "expected": "The administrator reads the import's own error, even when its media could not be removed, and the next import starts at once without a second copy of the demo records or a Sales Manager role left from the failed one."
  },
  {
    "key": "demo.failed-import-concurrent",
    "title": "Start several servers on one database after a demo import failed",
    "expected": "One server takes back the failed import and imports the demo data again; the others import nothing, and should that server fail again, the next start still recovers it, so the workspace ends with a single copy of the demo records."
  },
  {
    "key": "demo.failed-import-review",
    "title": "Resume a demo import that stopped while creating conversations",
    "expected": "Restarts import nothing and the log asks for a check; after the administrator deletes the leftover conversations the confirm command lists and confirms, the next start imports the demo once, with exactly one set of assistant and WhatsApp conversations."
  }
]
```
