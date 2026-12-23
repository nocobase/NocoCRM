---
function: API keys
---

```json
[
  {
    "key": "keys.lead-detail",
    "title": "Read a lead with a system key limited to leads and companies",
    "expected": "The key returns the selected lead from the list without restricted tasks or their history.",
    "permission": true
  },
  {
    "key": "keys.personal",
    "title": "Create a personal API key",
    "expected": "The new key appears under personal settings.",
    "permission": true
  },
  {
    "key": "keys.rotate",
    "title": "Replace a personal API key",
    "expected": "The replacement is issued for the selected key."
  },
  {
    "key": "keys.remove",
    "title": "Revoke a personal API key",
    "expected": "The key disappears from the active list."
  },
  {
    "key": "keys.member",
    "title": "Revoke a member's API key",
    "expected": "The revoked key is absent from the member's keys.",
    "permission": true
  },
  {
    "key": "keys.rules",
    "title": "Configure personal key rules",
    "expected": "The saved rules appear in system settings.",
    "permission": true
  },
  {
    "key": "keys.system",
    "title": "Create a system API key",
    "expected": "The new identity appears in the system key list.",
    "permission": true
  },
  {
    "key": "keys.edit",
    "title": "Update a system key's permissions",
    "expected": "The identity shows its revised permission selection.",
    "permission": true
  },
  {
    "key": "keys.rotateSystem",
    "title": "Rotate a system key",
    "expected": "The selected identity receives a new key."
  },
  {
    "key": "keys.suspend",
    "title": "Disable a system key",
    "expected": "The identity is marked disabled.",
    "permission": true
  },
  {
    "key": "keys.restore",
    "title": "Enable a system key",
    "expected": "The identity returns to active status.",
    "permission": true
  },
  {
    "key": "keys.delete",
    "title": "Remove a system key",
    "expected": "The removed identity disappears from the list."
  }
]
```
