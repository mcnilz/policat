# 10: Process signing confirmation through local mail

**What to build:** A supporter can submit the embedded form and confirm participation through the local mailbox while the organizer sees the correct status.

**Blocked by:** [09: Create and embed a petition](09-create-and-embed-a-petition.md)

**Status:** ready-for-agent

- [ ] Extend the browser scenario with one unique synthetic signing. Verify pending status in administration and an unchanged public participant count.
- [ ] Run the documented local queue command and locate the matching confirmation message in the sink. Obtain the link only from that message using ordinary application routes.
- [ ] Follow the link and verify counted and verified status in administration. The public counter increases by exactly one within the documented refresh interval without a forced cache clear.
- [ ] Verify the test neither uses stress-mode shortcuts nor exposes confirmation codes, supporter details or credentials in logs, screenshots or reports.
