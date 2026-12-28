# Public publishing checklist

This repository is a release candidate; no public release has been performed by the development agent.

## 1. Confirm the repository and maintainer identity

The manifest and LICENSE name `antixiaoe`, and the manifest points to `https://github.com/antixiaoe/dsh-dingtalk-minutes`. Confirm that this exact repository exists, is public, and is the release source before publishing. The repository field lets the community catalog associate the npm package with the GitHub listing.

The current community submission rules require a real, maintained public repository that is at least one day old and has the `dsh-plugin` topic. A placeholder or README-only repository is not eligible. npm publication is recommended for one-click installation but is not a catalog prerequisite; a GitHub source repository or Release tarball can also be listed.

## 2. Verify the exact release artifact

```sh
npm run check
npm test
npm pack --dry-run
```

Confirm that the archive includes the Host/Client runtime, patch, locales, icon, detail documents, screenshots manifest, license, and documentation. Confirm that it excludes `.env`, credentials, `node_modules`, local archives, and real meeting data.

## 3. Publish the source and npm package

- Push the release to a public GitHub repository whose default branch contains `package.json` and `cordis.patch.yml`.
- Add GitHub topics `dsh-plugin`, `deepseek-harness`, and `dsh`.
- Publish with `npm publish --access public` using the maintainer's own npm authentication.
- Create a tagged GitHub Release with the changelog and the packed tarball as a fallback installation artifact.

New npm versions may be subject to a pnpm minimum-release-age waiting period. Document that delay rather than advising users to bypass supply-chain protections.

## 4. Submit the community catalog entry

Follow the current [dsh-market publishing guide](https://dshmarket.com/zh/guides/publish-a-plugin/) and the current [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) contribution rules.

The current guide uses one new file at `data/plugins/OWNER__REPO.yml` in a fork of `awesome-dsh-plugin/awesome-dsh-plugin`. The current entry schema allows only `url`, `name`, `category`, `description`, `icon`, and `tarball`; do not add `npm` or `keywords` to the YAML. `description.en` is required, non-empty, single-line, and should end with a period. `description.zh` is recommended for this plugin.

Use `category: voice` for this recording/ASR plugin. The optional catalog `icon` must be a GitHub-hosted HTTPS PNG/JPEG/WebP bitmap; the DSH `icon.svg` cannot be used as that catalog icon. `screenshots.json` is a separate optional 1–8 image gallery in the plugin repository. This release candidate supplies a PNG workflow illustration and does not claim it is a real UI screenshot.

See `market/antixiaoe__dsh-dingtalk-minutes.yml` and verify the current schema against the target repository immediately before submitting. Do not edit generated README files.

Do **not** open a plugin-entry PR against `dsh-market/dsh-market`; that repository is the market application, not the plugin catalog.

## 5. Post-release checks

- Confirm `npm view dsh-dingtalk-minutes version repository dsh.bundle` returns the release metadata.
- Install the packed tarball and then the public npm package into a disposable compatible DSH profile.
- Verify the dashboard, credentials, search, category editing, and status tool without using real sensitive meeting content.
- Keep the A1 Pro, audio-allowlist, UnionId, and visual-verification limitations in COMPATIBILITY.md until those checks are actually performed.
