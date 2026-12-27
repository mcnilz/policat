# 15: Configure sharing channels centrally and per action

**What to build:** Let administrators control which channels organizers can offer and let each action show its own selection.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Restrict central changes to administrators and action choices to authorized organizers. Persist both settings and verify unauthorized changes are rejected.
- [x] Offer Facebook, WhatsApp, Twitter and email subject to existing device rules. Preserve defaults for unconfigured actions and distinguish an explicitly empty selection.
- [x] Publish two actions with different selections and a shared channel. Disable that channel centrally after loading both embeds and verify it disappears from both after normal cache refresh without manual clearing.
- [x] Check localized titles, encoded destinations and email content without contacting providers. Verify no automatic external requests and preserve independent donation and embed controls.

## Resolution

Run the sharing scenario. Playwright Chromium verified the unconfigured defaults, saved selections on two actions, denied anonymous and unrelated campaign manager posts with unchanged selections, localized share destinations and central removal after normal refresh. With an explicit empty selection, the donation and embed controls remained. A query parameter did not vary the cached form reliably. The existing frame version now includes the effective channels. Saving unrelated settings during partial and complete site restrictions preserves the original selection. See [frontend evidence](../../../docs/frontend-build.md).
