# 1.0.0 release verification

Status: `1.0.0` published with npm provenance; production verification is pending.

## Automated evidence

- 12 unit/editor tests pass; editor assets validation passes.
- The 180-tab layout tree built in about 10.5 ms in the latest local test run.
- The packed tarball installs in a clean temporary npm prefix.
- CI covers Node.js 22/24/26 and Node-RED 4.1/5.
- The RC release workflow published `1.0.0-rc.2` with provenance under the `next` dist-tag.
- npm Trusted Publishing for `redkern/node-red-flow-folders`, workflow `release.yml`, environment `npm` is configured (operator confirmation, 2026-12-08). Stable releases publish through this OIDC workflow.
- The `v1.0.0` workflow completed successfully and published `1.0.0` via OIDC; npm now serves it as `latest`. [Workflow run](https://github.com/redkern/node-red-flow-folders/actions/runs/48094788598) · [Sigstore provenance](https://search.sigstore.dev/?logIndex=4299612628).

## Isolated acceptance evidence

Testing used a local Docker Compose harness bound to `127.0.0.1:18881–18884`, with synthetic flows and a private Git daemon:

- Node-RED 5.0.10 / Node.js 24.22.3: one master and two workers.
- Node-RED 4.1.15 / Node.js 22.23.2: compatibility instance.
- All four instances ran `1.0.0-rc.2`; the UI checks on master and compatibility used a locally packed build containing the current working-tree fix.
- The master pushed commit `06c56e3` to the test Git repository; both workers cloned it. After restarting all three, they retained the same revision and flow/layout state.
- Node-RED 4.1.15 received the same synthetic flow through the API; Git Projects persistence was not configured on that compatibility instance.
- In the Node-RED 5.0.10 UI, folder focus, folder creation, undo/redo/undo, and grouped-flows migration undo/redo were exercised. The layout and sidebar stayed synchronized, and no `flows:change` `TypeError` or browser console errors occurred.
- In the Node-RED 4.1.15 UI, folder focus and folder creation undo/redo/undo passed; the layout and sidebar stayed synchronized, with no browser console errors.
- Temporary migration and folder data was reverted after testing; no flows were deployed to a production instance.

## Post-release verification

- Complete deployment and operational acceptance in the intended production-like environment.
- Verify the published package in the intended production Node-RED environment and record the results.

Production validation is scheduled after publication at the release owner's direction. The isolated harness does not replace that production check.
