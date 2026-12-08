# Release readiness

Before promoting a release:

- Run `npm ci`, `npm test`, `npm run check:editor`, `npm run verify:requirements`, and `npm run check:pack`.
- Test both Node-RED 4.1 and 5.x in a clean user directory.
- Confirm deploy/restart persistence and undo/redo behavior in the editor.
- Review `docs/spec.md` requirements marked for the target release.

## Publication

Stable releases use a matching `vX.Y.Z` tag. The GitHub Actions release workflow validates the tag and package
version, runs the test gates, audits production dependencies, and publishes with npm provenance through trusted
publishing. Node-RED palettes are published from public repositories; do not publish from a workstation.
