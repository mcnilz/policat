# 17: Verify the modernized frontend end to end

**What to build:** Give maintainers evidence that the combined changes reduce dependency exposure while preserving publishing and participation.

**Blocked by:** 07: Replace Chosen in administration forms, 08: Replace Select2 in searchable fields, 09: Simplify resizing and placeholder highlighting, 10: Modernize Markdown editing and preview, 11: Simplify color selection across administration and widgets, 12: Modernize Bootstrap and review positioning libraries, 13: Localize and preview the privacy label, 14: Flag missing English site content during setup, 15: Configure sharing channels centrally and per action, 16: Offer an optional support link

**Status:** ready-for-agent

- [ ] Compare two independent clean builds by relative path and digest including maps. Verify bad input rejection, offline compilation and the documented clean installation workflow.
- [ ] Compare direct and transitive counts against ticket 01 using the same method. Account for separately fetched and bundled code, explain reductions and exceptions, and review audit findings, licenses, notices and remaining risks.
- [ ] Record test date and actual current stable desktop and mobile browser versions. Identify untested combinations explicitly. Keep screenshots local and explain visual differences against the baseline.
- [ ] Run isolated setup, publishing, editing, pledge response, sharing and support journeys together. Verify bilingual previews and anonymous separate-origin embeds through validation, signing, sink confirmation and counter refresh. Fail on missing assets or unexpected external requests.
- [ ] Publish sanitized evidence and outstanding gaps. Leave epic closure to a separate review of all outcomes.
