# Git-tracked Markdown issues

Use this repository as the issue tracker. Publish by adding the shared Markdown files to Git. Keep them after completion. Do not publish external issues or use this directory for private notes, logs or credentials.

- Read the feature spec at `.scratch/<feature-slug>/spec.md` and the referenced issue including comments. Qualify ambiguous numbers with the feature slug.
- When publishing, closing or reopening an epic spec, update its link and checkbox in the [epic checklist](../modernization-plan.md#epic-checklist) in the same commit.
- For `/to-tickets`, review the breakdown with the maintainer first. Write one approved ticket per `.scratch/<feature-slug>/issues/NN-<slug>.md`. Start at 01 in dependency order and preserve existing numbers.
- Include a title, **What to build**, **Blocked by**, **Status** and acceptance checkboxes. List direct blockers by number and title, or write "None". Use the [triage labels](triage-labels.md). Append discussion under `## Comments`.
- Start a ready ticket only when every blocker is resolved. To close it, check verified criteria and append evidence under `## Resolution`. Keep triage separate from closure. Close the spec after verifying its outcomes across all tickets.

## Wayfinding operations

For `/wayfinder` use `.scratch/<effort>/map.md` and numbered child files in its `issues/` directory. Include Type (research, prototype, grilling or task) and Blocked by. Choose the lowest-numbered unclaimed question whose blockers are resolved. Set Status to claimed before work, then append an Answer, set Status to resolved and link the decision from the map.
