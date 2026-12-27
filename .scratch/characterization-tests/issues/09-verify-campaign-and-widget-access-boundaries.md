# 09: Verify campaign and widget access boundaries

**What to build:** A campaign administrator can verify who may view, search, prepare and retrieve participant and subscriber data.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [x] Create two campaigns, separate widget owners, a campaign administrator, a limited member and an unrelated account. Define expected permissions for each actor and resource before running checks.
- [x] Use independent sessions to exercise allowed and denied listing, search, export preparation and file retrieval through the interface and ordinary direct requests.
- [x] Check access across campaigns, actions and widget ownership boundaries, including a file prepared by another actor. Verify denied requests disclose no records and create no unauthorized side effects.
- [x] Report any disclosure or unauthorized mutation as a defect. Provide reusable synthetic ownership and access cases for search and export checks.

## Comments

At cd9667a with the scenario from 9b0e0e2, run `./characterize.ps1 -Scenario access` on the fresh schema. From an authorized list choose Download. A successful export should expose only eligible records to its creator. Two availability defects limit the files available to test.

- All nine effective participant attempts returned HTTP 500 while creating the download, including the limited member's fallback view. In an isolated diagnostic run MySQL reported error 1366 for the integer subscriber column. `dataActions::buildDownloadByRequest` passes boolean false for participant downloads (history b913223).
- Both campaign subscriber downloads returned HTTP 500 during CSV preparation. `Download::writeCsv` calls `getKind()` on a missing petition for campaign downloads (history 94e02ee). Action and widget subscriber downloads completed.

These failures are reported observations. No participant or campaign file was available to verify retrieval. The member's subscriber route showed the authorized participant list without raw addresses. The maintainer subsequently decided to [deny unauthorized subscriber requests with HTTP 403](../../../docs/access-characterization.md#subscriber-access-decision).

## Resolution

Implemented in 9b0e0e2. See the [access matrix and reusable fixtures](../../../docs/access-characterization.md). The Docker run above exited 0. Six independent accounts exercised 84 listing and search combinations including 68 denials. Denied direct exports returned no records or preparation controls. Five subscriber files from three actions and two independently owned widgets matched the expected identities and were byte-identical across browser and direct retrieval. The five other accounts per file received 50 denials across processing and retrieval. No unauthorized disclosure or change to the checked records was observed.
