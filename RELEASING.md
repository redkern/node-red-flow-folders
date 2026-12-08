# Release readiness

Before promoting a release:

- Run `npm ci`, `npm test`, `npm run check:editor`, `npm run verify:requirements`, and `npm run check:pack`.
- Test both Node-RED 4.1 and 5.x in a clean user directory.
- Confirm deploy/restart persistence and undo/redo behavior in the editor.
- Review `docs/spec.md` requirements marked for the target release.

## Publication

Stable releases use a matching `vX.Y.Z` tag. The GitHub Actions release workflow validates the tag and package
version, runs the test gates, audits production dependencies, and publishes with npm provenance.

The initial prerelease (`1.0.0-alpha.1`) uses the `NPM_BOOTSTRAP_TOKEN` secret in the protected `npm` environment
and publishes under the `next` dist-tag. npm also creates `latest` on the first package publication. After the
package exists, configure npm Trusted Publishing for this repository and workflow, remove the bootstrap secret,
and revoke the token. Stable releases publish only through OIDC.

Node-RED palettes are published from public repositories; do not publish from a workstation.

## RC to stable gate

Stable `1.0.0` is blocked until [`docs/rc-verification.md`](docs/rc-verification.md) is marked complete with
four-production-instance evidence. Create the stable tag only on the verified commit:

```sh
git tag -a v1.0.0 -m "v1.0.0"
git push origin v1.0.0
```
