# 05: Modernize jQuery usage in embedded widgets

**What to build:** Let anonymous supporters sign through the generated embed without loading jQuery 1.10.2.

**Blocked by:** 04: Simplify and secure the asset build

**Status:** ready-for-agent

- [x] Remove the legacy runtime and archive from the signing path and build after checking all consumers. Preserve the separate administration entry point and public snippet contract.
- [x] Load English and German snippets in fresh sessions on a separate host. Check resizing, validation feedback, links and control visibility with no missing assets or host-page interference.
- [x] Submit a valid signing, confirm through the local mail sink and observe the counter refresh without clearing caches. Verify an already open form survives an unrelated version change.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

[Frame runtime and dependency evidence](../../../docs/frontend-build.md#05--signing-frame). Localization passed in both languages. The first signing checks failed before pending state. Waiting for the border transition allowed the invalid feedback assertion to complete. After a campaign rename the original form produced one pending signing, then one verified signing and a public count of one after Mailpit confirmation without cache clearing.
