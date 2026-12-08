# 1.0.0 RC verification

Status: pending production-like acceptance

## Automated evidence

- 12 unit/editor tests pass.
- 180-tab layout tree builds in 10 ms locally.
- The packed tarball installs in a clean temporary npm prefix.
- CI is configured for Node.js 22/24/26 and Node-RED 4.1/5 matrix runs.
- Release workflow publishes prereleases under the `next` dist-tag with provenance.
- Node-RED 5.0.10 editor smoke verified folder focus (including restoration of a previously hidden tab), fuzzy picker keyboard controls, grouped-flows migration undo/redo, Deploy, and reload persistence.

## Required before 1.0.0

- Deploy the RC on four production-like Node-RED instances.
- Verify master-to-worker Git layout persistence on at least two workers.
- Verify redeploy, restart, undo/redo, folder focus, migration, and 180-tab navigation.
- Record node and Node-RED versions, flow copy size, duration, and any browser compatibility findings.
- Configure npm Trusted Publishing for `redkern/node-red-flow-folders`, workflow `release.yml`, environment `npm`.
- Remove `NPM_BOOTSTRAP_TOKEN` only after OIDC publication succeeds.

Stable release is blocked until this record is marked complete.
