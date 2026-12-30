# Security and privacy

## Personal-session credentials

Version 0.4.0 uses one opaque `DINGTALK_PERSONAL_SESSION` credential in the DSH credential store. It contains the personal `oauth_k1`-derived token, its actual expiry when DingTalk provides one (`null` for a session cookie), and the cookies required by the supported DingTalk web endpoints. Enterprise AppKey/AppSecret, device SN, and operator UnionId credentials are not used by the personal flow.

Tokens and cookies are not placed in the bundle patch, source code, archive or index, dashboard status responses, or Agent output. Status exposes only non-secret connection state and expiry information. Login, cancellation, and disconnect are dashboard-only user actions; the Agent tool cannot read or replace the session.

The local DSH credential provider protects its file for the current OS user, but Agent tool processes run as that same user. This is not an isolation boundary against a malicious process running as the same OS account.

## Local files and browser profile

The plugin's own files stay under the configured `dataDir` (default `~/.dsh/dingtalk-minutes`):

- `index.json` and `records/` contain meeting metadata, audio, transcripts, summaries, local categories, tags, notes, and search text. Categories, tags, and notes are local-only metadata and are not uploaded by dashboard edits. Explicitly regenerated summaries add validated JSON, Markdown, deterministic SVG, source/coverage metadata, and job state without replacing the original DingTalk summary.
- `browser-profile/` is a dedicated Chrome profile containing sensitive logged-in web state. Treat it as a credential-equivalent secret and keep it under `dataDir`; do not reuse it as an everyday browsing profile or publish it.
- Audio downloads have a 512 MiB per-file ceiling enforced against both `Content-Length` and a streaming byte counter. Overflow, including an unterminated body, destroys the stream and removes the temporary file without replacing earlier audio. The temporary file is also verified as nonempty before rename, so an empty replacement cannot delete valid audio or leave stale ready metadata.
- Personal record directories use stable hashes of DingTalk UUIDs, not unsanitized remote identifiers. Personal audio is `audio.mp3`; existing legacy enterprise files retain their original paths and remain readable but are not refreshed.

Disabling or uninstalling stops future work but does not delete the archive, browser profile, or saved credential. **Disconnect** deletes the personal-session credential but retains local files. Remove all of these explicitly when they are no longer needed.

## Network access

The plugin connects to:

- `https://shanji.dingtalk.com` for personal QR login, minutes pages, and optional browser-based MP3 URL discovery.
- `wss://webalfa-cm3.dingtalk.com/long` for authenticated WS/LWP list, detail, and transcript operations.
- `https://mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com` for cloud MP3 downloads using accepted HTTPS URLs.
- `https://registry.npmjs.org` for the public latest-version manifest only; no account, device, meeting, or archive data accompanies this request.

Chrome DevTools uses HTTP/WebSocket only on `127.0.0.1` with an ephemeral port. It is not exposed on a public or LAN interface.

There is no telemetry, analytics, advertising, remote update code, shell command execution, or install-time script. Chrome is launched directly with `shell: false`. The plugin does not send meeting content to DeepSeek or an analytics service during login or synchronization. Local categories, tags, and notes are not included in DingTalk update requests because metadata edits never call DingTalk. Full-archive Agent `search`, `get`, `sync`, and `organize` actions are denied by default. If an administrator explicitly enables `allowAgentArchiveAccess`, any session with the tool can use them, and returned fields can enter that session's model context; this opt-in also relaxes the summary-session isolation boundary.

## Summary-session and generated-content boundaries

- Only an explicit dashboard **Regenerate summary** action calls `startSummary`. The Host requires a workspace ID selected by the Client from exactly one workspace titled `DINGTALK`, creates a new session without a caller-supplied session ID, and submits the prompt automatically. Zero or multiple workspace matches fail closed; existing conversations and drafts are not reused.
- Full-archive Agent actions are Host-denied unless `allowAgentArchiveAccess: true` is explicitly configured. Consequently, a prompt-injected summary session cannot use this plugin to enumerate, read, sync, or reorganize other records under the secure default. The two summary actions still require the current pending `(record ID, job ID)` binding. Other DSH tools enabled in the workspace are outside this plugin's authorization boundary and should be restricted appropriately for sensitive archives.
- The initial prompt contains record/job identifiers and title, not the full source. The new session reads the selected source in bounded chunks through `read-summary-source`. Ordinary `get` and generated-summary detail text each retain independent 16,000-character limits and are not used to pretend a long meeting was fully read.
- `save-summary` requires the current pending job ID. Stale, cancelled, or already completed jobs cannot replace a newer result. Starting a new job does not clear the last successful artifacts, and job errors are stored separately from success state.
- Model input is bounded structured JSON. The Store validates array sizes, text lengths, evidence IDs, decision states, actual source coverage, and continuous source quotations (allowing whitespace differences). The model does not supply trusted source kind, source length, title, or generation time.
- Markdown and SVG are rendered deterministically by the plugin. Model-provided HTML, SVG, scripts, external resources, and markup are not saved as active content. SVG text is XML-escaped and uses system fonts, `<title>/<desc>`, and no external resources.
- The visual-summary route requires an authenticated Harness Peer, a known record with ready generated output, no-store caching, `nosniff`, and a restrictive sandboxed CSP. The Client displays it as an `<img>`, not injected DOM, iframe, or portal.
- `prompt accepted` is only a submission receipt. The UI treats the operation as complete only after the save tool validates and writes the artifacts. The current DSH model provider still processes the selected source and generated content; review [Privacy notice](PRIVACY.md) before using sensitive meetings.

## Browser and Host boundaries

- Chrome is launched with a plugin-owned profile under `dataDir`; the plugin does not attach to an existing everyday browser.
- The CDP address is loopback-only. Browser evaluation uses a fixed expression for the optional MP3 fallback rather than injecting remote identifiers or page data as JavaScript source.
- Login completion, cancellation, fallback completion, and plugin disposal close only the Chrome process and CDP connections owned by that operation. A pre-existing Chrome process is never signalled.
- Routine list/detail/transcript synchronization uses WS/LWP and does not require a persistent browser. Automatic sync runs only while the plugin is enabled and the DSH Host is running.
- Dashboard data uses authenticated DSH Host Remote calls with strict descriptors.
- The local audio and visual-summary routes require an authenticated Harness Peer and serve only known record IDs. Audio responses reject invalid ranges and use private, no-store caching headers; SVG responses use no-store, `nosniff`, and a restrictive CSP.
- Plugin disposal aborts and awaits active synchronization before the replacement instance starts.

## Interface and verification limits

The personal flow relies on undocumented DingTalk web interfaces, not stable official OpenAPI. Interface changes can alter behavior or require adaptation. A real personal account has synchronized three records with ready audio, transcripts, and AI summaries. Real desktop audible MP3 playback, cookie expiry/logout/revocation, and reauthentication remain pending; long multi-chunk model sessions are also unverified. See [Compatibility evidence](COMPATIBILITY.md). The former enterprise real-organization flow was not live-verified either.

## Reporting

Do not include `oauth_k1`, other cookies, tokens, signed media URLs, meeting content, browser profiles, credentials, or private file paths in public issues. Use the repository's private vulnerability reporting or Security Advisory flow for sensitive reports.
