# 13: Deliver a private deletion task

**What to build:** Give the responsible data owner an immediate dashboard task to remove external copies and a generic first notice.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] For each distinct applicable deletion create one immediate task visible only to authorized users. Replaying a deletion adds none. Retain only the supporter email as identification and explain external cleanup.
- [ ] Trace the first notice through queue, transport acceptance and Mailpit. Verify the correct owner and authenticated dashboard destination. Omit supporter details from subject, body and URL.
- [ ] Check denial for an unrelated user. Authorized closure deletes the task including its identifying data. Record evidence for any missing delivery without assuming a cause.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
