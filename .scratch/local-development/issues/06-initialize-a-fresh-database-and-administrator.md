# 06: Initialize a fresh database and administrator

**What to build:** A developer can initialize an empty MySQL volume and authenticate as a synthetic administrator using a locally generated credential.

**Blocked by:** [05: Bootstrap PoliCAT and its CLI](05-bootstrap-policat-and-its-cli.md)

**Status:** ready-for-agent

- [ ] Document one PowerShell initialization path that creates the schema, records its baseline version and loads only synthetic fixtures.
- [ ] Provide a private way to obtain the generated administrator credential. No shared fixture password grants access and logs contain no credentials.
- [ ] Verify an ordinary login reaches authenticated administration and an invalid password is rejected. This check can run without compiled browser assets.
- [ ] Repeat initialization against populated data and verify it preserves existing records and credentials or stops safely with clear instructions.
