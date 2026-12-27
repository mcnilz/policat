# 15: Configure sharing channels centrally and per action

**What to build:** Let administrators control which channels organizers can offer and let each action show its own selection.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Restrict central changes to administrators and action choices to authorized organizers. Persist both settings and verify unauthorized changes are rejected.
- [ ] Offer Facebook, WhatsApp, Twitter and email subject to existing device rules. Preserve defaults for unconfigured actions and distinguish an explicitly empty selection.
- [ ] Publish two actions with different selections and a shared channel. Disable that channel centrally after loading both embeds and verify it disappears from both after normal cache refresh without manual clearing.
- [ ] Check localized titles, encoded destinations and email content without contacting providers. Verify no automatic external requests and preserve independent donation and embed controls.
