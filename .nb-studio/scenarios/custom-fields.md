---
function: Custom fields
---

```json
[
  {
    "key": "custom-fields.add",
    "title": "Add a company field of the administrator's own",
    "expected": "The new field appears at the end of the company Profile card and in the company form, and a value entered there is still shown after the page is reopened."
  },
  {
    "key": "custom-fields.types",
    "title": "Fill a field of each type on a contact",
    "expected": "Text, long text, number, date, single choice, multiple choice and link values are each saved and shown on the contact, with long text after the other custom fields."
  },
  {
    "key": "custom-fields.order",
    "title": "Reorder custom fields by dragging",
    "expected": "The new order appears on record pages; a long text field and another kind of field cannot be dragged past each other."
  },
  {
    "key": "custom-fields.off",
    "title": "Turn off a field and turn it on again",
    "expected": "While off, the field is absent from record pages, forms and filters; once on again, the earlier values are back."
  },
  {
    "key": "custom-fields.delete",
    "title": "Delete a field that records have values for",
    "expected": "The confirmation says how many records hold a value; afterwards the field is gone from every record, while earlier timeline changes still name it."
  },
  {
    "key": "custom-fields.required",
    "title": "Create a company with a required custom field left empty",
    "expected": "The form says the field is required and no company is created until it is filled."
  },
  {
    "key": "custom-fields.settings-access",
    "title": "Manage custom fields only with access to CRM settings",
    "expected": "An administrator can add, change and delete fields; a sales representative cannot open the settings page, and their direct requests to change or delete fields are refused.",
    "permission": true
  },
  {
    "key": "custom-fields.read-access",
    "title": "Read records without permission for custom fields",
    "expected": "With a permission set whose company fields leave out custom fields, the company page, form and list filter show none of them, and searching for a custom value finds no company by it.",
    "permission": true
  },
  {
    "key": "custom-fields.find",
    "title": "Find companies by a custom value",
    "expected": "Filtering by a single-choice field lists only the companies with that choice, and the list search finds a company by a custom text value."
  },
  {
    "key": "custom-fields.history",
    "title": "See who changed a custom value",
    "expected": "The record's timeline names the field by its label with the old and new values."
  },
  {
    "key": "custom-fields.csv",
    "title": "Export companies and import them with custom values",
    "expected": "The exported file has one column per field that is turned on, named by its label, and importing a file with those columns fills the values."
  },
  {
    "key": "custom-fields.convert",
    "title": "Convert a lead that holds custom values",
    "expected": "The contact and the company each receive their own custom values; an existing company keeps the values it already had."
  },
  {
    "key": "custom-fields.merge",
    "title": "Merge two leads whose custom values differ",
    "expected": "Each differing custom field can be picked from either lead, two different long texts can both be kept, and the remaining lead shows the chosen values."
  },
  {
    "key": "custom-fields.capture",
    "title": "Fill custom fields while reviewing a record the AI organised",
    "expected": "A lead and a company created from the AI's draft show the custom values entered during the review."
  },
  {
    "key": "custom-fields.assistant",
    "title": "Tell the assistant a value that belongs in a custom field",
    "expected": "The proposed change names the custom field with its old and new values and adds no comment repeating it; after confirming, the record shows the new value."
  },
  {
    "key": "custom-fields.assistant-lead",
    "title": "Tell the assistant about a customer while on an open lead",
    "expected": "The proposed change writes the custom values to the lead itself, creates no contact and changes no company of the same name."
  },
  {
    "key": "custom-fields.assistant-choice",
    "title": "Give the assistant a choice the field does not have",
    "expected": "The assistant says the choice is not available and lists the existing ones, and the field keeps its value."
  }
]
```
