# Public publishing checklist

This repository is a release candidate; no public release has been performed by the development agent. On 2026-12-30 the public npm registry returned 404 for `dsh-dingtalk-minutes`, so installation by package name is unavailable until the maintainer publishes it. The GitHub repository was publicly accessible and more than one day old, but had no repository topics; the required `dsh-plugin` topic and other release steps remain incomplete. A real personal account has synchronized three records with ready audio, transcripts, and AI summaries. Real desktop audible MP3 playback, cookie expiry/logout/revocation, and reauthentication remain pending. Real DSH sessions have saved all three artifacts from both a synthetic DingTalk-AI-summary fallback and a real 5,702-character full-ASR source; long multi-chunk model sessions remain open. The former enterprise implementation was not verified against a real organization or device either.

## 1. Confirm the repository and maintainer identity

The manifest and LICENSE name `antixiaoe`, and the manifest points to `https://github.com/antixiaoe/dsh-dingtalk-minutes`. Confirm that this exact repository exists, is public, and is the release source before publishing. The repository field lets the community catalog associate the npm package with the GitHub listing.

The current community submission rules require a real, maintained public repository that is at least one day old and has the `dsh-plugin` topic. A placeholder or README-only repository is not eligible. npm publication is recommended for one-click installation but is not a catalog prerequisite; a GitHub source repository or Release tarball can also be listed.

## 2. Verify the exact release artifact

```sh
npm run check
npm test
npm pack --dry-run
```

Confirm that the archive includes the Host/Client runtime, personal login and WS/LWP modules, patch, locales, icon, detail documents, screenshots manifest, market metadata, license, and documentation. Confirm that it excludes `.env`, DSH credentials, `node_modules`, local archives, `browser-profile`, and real meeting or login data. Extract the packed artifact into a temporary directory and run its shipped `npm test` there as well, so missing package-only files cannot be hidden by the development checkout. A profile-local package manager may warn that Cordis/DSH/Schemastery peers are not dependencies of that profile; verify actual activation with the DSH-provided Host runtime rather than either ignoring the warning without testing or treating the warning alone as proof that installation failed.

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

## 5. Post-release checks and pending acceptance

- Confirm `npm view dsh-dingtalk-minutes version repository dsh.bundle` returns the release metadata.
- Install the packed tarball and then the public npm package into a disposable compatible DSH profile on Node.js 22 or newer.
- Verify the dashboard, filter-aware overview/charts, search, fixed-category quick selection, legacy-category filtering, card tag editing, note display/clearing, original-title detail behavior, local legacy-record readability, and all seven Agent actions without exposing real sensitive meeting content. Confirm full-archive Agent actions are denied by default and work only after an intentional `allowAgentArchiveAccess` opt-in.
- Use synthetic meeting content to verify unique-DINGTALK-workspace selection, fresh-session prompt submission, accepted-versus-saved states, chunked reading, evidence rejection, stale-job protection, generated Markdown/JSON/SVG persistence, original-summary preservation, and responsive layouts at desktop, 900/899, 620, and 390px.
- Keep real desktop audible MP3 playback, cookie expiry/logout/revocation, reauthentication, long multi-chunk model sessions, upgrade behavior, and any still-open rendered-browser limitations in COMPATIBILITY.md until accepted. The tested personal account's QR login, three-record live synchronization, cloud MP3 download, and full-ASR summary save are verified; automated mocks alone were not treated as evidence for those results.
- When acceptance is scheduled, use an authorized personal test account; verify direct and Chrome-fallback MP3 retrieval, owned-Chrome cleanup, credential redaction, read-only legacy archives, and retention after disconnect. Do not publish tokens, cookies, signed URLs, browser profiles, or meeting content as test artifacts.
