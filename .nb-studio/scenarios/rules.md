---
function: Access rule maintenance
---

```json
[
  {
    "key": "rules.default",
    "title": "Retire a default access rule",
    "expected": "The edited rule disappears from Default access after removal.",
    "permission": true
  },
  {
    "key": "rules.share",
    "title": "Retire a sharing rule",
    "expected": "The edited rule disappears from Sharing rules after removal.",
    "permission": true
  },
  {
    "key": "rules.restrict",
    "title": "Retire a restriction rule",
    "expected": "The edited rule disappears from Restriction rules after removal.",
    "permission": true
  }
]
```
