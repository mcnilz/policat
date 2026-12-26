# 06: Initialize a fresh database and administrator

**What to build:** A developer can initialize an empty MySQL volume and authenticate as a synthetic administrator using a locally generated credential.

**Blocked by:** [05: Bootstrap PoliCAT and its CLI](05-bootstrap-policat-and-its-cli.md)

**Status:** ready-for-agent

- [x] Document one PowerShell initialization path that creates the schema, records its baseline version and loads only synthetic fixtures.
- [x] Provide a private way to obtain the generated administrator credential. No shared fixture password grants access and logs contain no credentials.
- [x] Verify an ordinary login reaches authenticated administration and an invalid password is rejected. This check can run without compiled browser assets.
- [x] Repeat initialization against populated data and verify it preserves existing records and credentials or stops safely with clear instructions.

## Resolution

MySQL 8.4.13 accepted the generated schema. Loaded baseline 250, roles and 20 languages without the historical profiles. AJAX POST /login rejected an invalid password. The generated credential unlocked /admin/store and /admin/user links on /admin. A second init refused before DDL and login still worked.
