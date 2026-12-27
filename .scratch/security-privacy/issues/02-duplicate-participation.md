# 02: Prevent duplicate participation and replay

**What to build:** Let a supporter retry or request another link without creating a second participation or exposing a previous signing.

**Blocked by:** 01: Confirm participation deliberately

**Status:** ready-for-agent

- [ ] Compare sequential controls with measured overlapping submissions across widgets and languages. One address yields one signing per action and one initial message when required. Different actions remain independent.
- [ ] An unchanged confirmed repeat returns the neutral new-submission response without changing data, search terms, counts or mail.
- [ ] Resending for an unchanged pending request leaves earlier valid links usable. Try both orders and overlap distinct links. Only the first success affects counts, quota, deliveries and export eligibility.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
