# poc-npm-publisher

Proof of concept for the registry decision: a private scoped npm package built with TypeScript and
published to GitHub Packages, not to a self-hosted registry.

Package: `@hassan-kamel/poc-tokens`
Registry: `https://npm.pkg.github.com`

## What it proves

1. A package whose scope matches the GitHub account (`hassan-kamel`) publishes to GitHub Packages.
2. Publishing from GitHub Actions needs no stored secret: `GITHUB_TOKEN` with `packages: write`.
3. The published tarball contains only the build output (`dist/`), not the source.

## Publish

Pushing a `v*` tag runs `.github/workflows/publish.yml`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Local build and tarball check:

```bash
npm install
npm run build
npm pack --dry-run
```

## Authentication

The workflow relies on the job-level `permissions: packages: write` and passes
`secrets.GITHUB_TOKEN` as `NODE_AUTH_TOKEN`. No personal access token is stored.

Local development against this registry needs a personal access token (classic) with
`read:packages`, because GitHub Packages does not accept fine-grained tokens:

```bash
npm login --scope=@hassan-kamel --auth-type=legacy --registry=https://npm.pkg.github.com
```
