# npm packages on GitHub Packages

This repository is the publishing side of a proof of concept: a small design-system workspace whose
packages are published to `https://npm.pkg.github.com` from this repository, and installed by a second
repository. Both repositories and all three packages are public. It exists to answer one question with
evidence: can GitHub Packages serve the Dsquares design system without a self-hosted npm registry?

The answer it demonstrates is yes, for public packages and for private ones, with different
authentication costs. Public visibility removes the access-grant problem but not the token
requirement; private visibility needs an access grant or a classic token. The details of both paths,
and the limits, are below.

## The packages

| Package | What it contains | Depends on |
|---|---|---|
| `@hassan-kamel/poc-tokens` | Palette, radius and spacing values, plus `token()` and `scale()` | nothing |
| `@hassan-kamel/poc-hooks` | `useTokens`, `useToken`, `useSpacing` over the token package | `poc-tokens`, `react` (peer) |
| `@hassan-kamel/poc-components` | `Button`, styled from the tokens through the hooks | `poc-tokens`, `poc-hooks`, `react` (peer) |

The graph is intentional: `components` -> `hooks` -> `tokens`. Publishing in that order is what makes
the registry installs resolve, and the release workflow enforces it.

## Visibility

The two repositories are public, and the three packages are set to public visibility. A package's
visibility is changed on the package's own settings page, under **Danger Zone** -> **Change
visibility**, not in the repository settings. There is no REST or GraphQL endpoint for it: the API can
delete and restore packages and versions, but not change visibility. The change is also one-way,
because GitHub does not allow a public package to become private again.

Public packages are free: their storage and transfer do not count against the private-package quotas.
They still require an access token to install, because the npm registry behind GitHub Packages does not
serve anonymous requests.

## What each file is for

| Path | Purpose |
|---|---|
| `package.json` | Workspace root. Declares the workspaces, the ordered build, the test fan-out, and the toolchain. Never published. |
| `package-lock.json` | Pins the full tree, including the workspace links. `npm ci` in CI depends on it. |
| `tsconfig.base.json` | Shared compiler options: ES2022, NodeNext, declarations, maps, strict, JSX react-jsx. |
| `packages/tokens/package.json` | Package manifest: name, version, entry points, `files: ["dist"]`, `publishConfig` (restricted, GitHub registry), `repository.directory`. |
| `packages/tokens/tsconfig.json` | Extends the base with `outDir: dist` and `rootDir: src`. |
| `packages/tokens/src/index.ts` | The token values, frozen, and the two accessors. |
| `packages/tokens/test/tokens.test.mjs` | `node:test` checks against the built `dist`, not the source. |
| `packages/hooks/*` | Same shape for the hooks package; its manifest declares `poc-tokens` and the React peer range. |
| `packages/components/*` | Same shape for the components package, with a `.tsx` source and JSX. |
| `.github/workflows/ci.yml` | Build and test every push and pull request. No publishing. |
| `.github/workflows/publish.yml` | Publish the three packages, in order, when a `v*` tag is pushed. |
| `.gitignore` | Keeps `node_modules/`, `dist/`, `*.tgz` and the local npm cache out of the repository. |

Each package ships `dist/` only. The tarball is built by `tsc`, the tests import the built output, and
the consumer imports the same built output, so a broken declaration file or a missing export fails
before anything is published.

## What the release workflow does, step by step

`.github/workflows/publish.yml`

1. **Trigger.** A pushed tag matching `v*`, or a manual dispatch. The tag is the release button; there
   is no publish on branch pushes.
2. **Checkout and Node.** `actions/setup-node` with the GitHub registry URL and the `@hassan-kamel`
   scope. Setup-node writes the `.npmrc` that maps the scope to the registry, so no `.npmrc` lives in
   the repository.
3. **`npm ci`.** Installs the exact lockfile, including the workspace links.
4. **Build and test.** Runs the ordered build (`tokens`, then `hooks`, then `components`) and every
   package test. A tag that does not build or test does not publish.
5. **Resolve dist-tag.** `v1.1.0` publishes as `latest`; a tag containing a hyphen, such as
   `v1.2.0-rc.1`, publishes as `next`. Pre-release tags never move `latest`.
6. **Publish in dependency order.** `npm publish --workspace` for each package, tokens first. A version
   already on the registry is skipped, so a retried release finishes only what is missing. The job
   token is `GITHUB_TOKEN` with `packages: write`; no stored secret is involved.
7. **Verify.** `npm view` reads each package version back from the registry, so a publish that
   silently landed with the wrong version fails the run.

`ci.yml` is the same build and test sequence without the registry, run on every push to `main` and on
every pull request.

## How a release works

- The package version is the contract. Bump `version` in each package you release, commit, then push a
  matching tag. The tag name is a label; the version is what the registry stores.
- A published version is immutable. The publish loop skips a version that already exists, so a
  retried release publishes only what is missing; a manual `npm publish` of an existing version fails
  with `403 ... cannot publish over the previously published versions`. Bump and tag again.
- All three packages are published on every tag. If only one changed, bump only that one; the other
  two will fail the job on the duplicate version. Publish the changed package alone with the manual
  dispatch by editing the loop, or bump all three. The simple rule for this workspace is: one version
  across the three packages.
- There is no `npm unpublish`. A bad version is deleted per version in the package settings or through
  the API, and deletion is permanent.
- The registry has no public npm proxy. The workspace installs public dependencies from npmjs and the
  scoped packages from GitHub Packages, which is why the scope mapping matters.

## How a consumer authenticates

A repository that installs these packages needs a token with `read:packages`, regardless of whether
the packages are public or private. There are two ways to satisfy that:

| Option | What it takes | When it works |
|---|---|---|
| Classic PAT in a repository secret | A classic token with `read:packages`, stored as a secret such as `PACKAGES_TOKEN`, exposed to npm as `NODE_AUTH_TOKEN` | Always, including from repositories on other accounts and from CI that is not a GitHub workflow |
| `GITHUB_TOKEN` with the package grant | The consuming repository is added under the package's **Manage Actions access** with a read role | GitHub Actions, for private packages, only after that grant |

With public packages, any token that carries `read:packages` can read them, so the grant only matters
for private packages. Fine-grained tokens cannot be used at all: the npm registry authenticates with
classic tokens only.

The grant route is the one that looks free and is the one that traps people. It is configured in the
package settings page, not in the repository settings, and there is no API to create or read it. The
consumer repository in this proof of concept hit exactly that wall: a `GITHUB_TOKEN` install returned
`403 ... permission_denied: read_package` until the repository was granted access, and the grant took
several attempts to land. The workflow in that repository therefore uses a PAT secret, with
`secrets.PACKAGES_TOKEN || secrets.GITHUB_TOKEN` so a later grant still works if the secret is removed.

A classic PAT is a real credential: it is scoped to the account, not to one package, and it counts as
a download for the package's transfer quota. Production use should keep it to `read:packages`, store
it as a selected-repository secret, and never commit it. The proof of concept temporarily used a
broader token while debugging; that is not the shape to copy.

## Limits worth knowing before adopting

Public packages are free. The storage and transfer rows below apply to private packages.

| Limit | Value |
|---|---|
| Package size | 256 MB per tarball |
| Names | scoped only, lowercase names and scopes, scope must match the owning account or organization |
| Storage, free organization | 500 MB private packages, shared with Actions artifacts |
| Transfer, free organization | 1 GB per month for private packages |
| Higher tiers | Team: 2 GB / 10 GB; Enterprise: 50 GB / 100 GB |
| Deletion | Per version, in the UI or by API; no `npm unpublish` |
| Auditing | No `npm audit` against this registry |

For a design-system package set measured in a few megabytes, storage is not the constraint. Transfer
matters once eighteen applications reinstall on every pipeline, which is why the quota is the number
to watch rather than the storage.

## Adding a package

1. Create `packages/<name>/` with `package.json`, `tsconfig.json`, `src/` and `test/`.
2. Set the name to `@hassan-kamel/poc-<name>` and the version to the current workspace version.
3. Add `files: ["dist"]`, `publishConfig` with the registry, and `repository.directory`.
4. Add it to the build script in dependency order, and to the publish loop.
5. Build and test locally, then tag.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `403 ... permission_denied: read_package` | The token cannot read the package, or the repository lacks the Actions grant | Use a classic PAT with `read:packages`, or grant the repository under Manage Actions access |
| `401 Unauthorized` | No token, or a token without `read:packages`, or a scope mismatch | Check `NODE_AUTH_TOKEN` and the scope in `setup-node` |
| `404 Not Found` on install | The scope is absent or has the wrong case, or the package name is misspelled | The scope must be `@hassan-kamel` exactly, lowercase |
| `E403` on publish | The token lacks `write:packages`, or the workflow has no `packages: write` permission | Add the permission and republish with a new version |
| `E403 ... cannot publish over` | The version already exists | Bump the version and tag again |
| `ENOLOCK` from `cache: npm` | The workflow caches npm without a lockfile | Commit the lockfile or drop the cache option |
| `npm error code EACCES` on a local install | A shared npm cache the user cannot write | Use a repository-local cache, or fix the cache ownership once |

## Where the evidence lives

The proof-of-concept report, with run IDs, the quota table and the recommendation for the eighteen
consuming applications, is `docs/reports/github-packages-poc.md` in the Dsquares workspace.
