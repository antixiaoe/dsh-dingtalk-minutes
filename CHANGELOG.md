# Changelog

## 0.4.4 — 2026-12-31

- Separate MP3 downloads from the ordinary 20-second API timeout. Each audio download now has a default 10-minute deadline covering both response headers and body streaming, configurable from 1 to 60 minutes with `audioDownloadTimeoutMinutes`, so larger recordings or slower connections are not aborted after 20 seconds.
- Convert audio-specific header/body timeout errors into a concise retryable Chinese message instead of exposing `The operation was aborted due to timeout`. A later synchronization retries the failed audio while preserving existing valid audio and the 512 MiB streamed-size limit.
- Refocus the bilingual README and catalog descriptions on the DingTalk A1 Pro automatic-local-archiving workflow, personal-account setup, and searchable local library. Move detailed acceptance evidence out of the product introduction while retaining compatibility, privacy, and platform limitations.

## 0.4.3 — 2026-12-30

- Open the saved **Regenerated** tab when returning to a record after the dashboard was unmounted by opening its DSH summary session. Previously, completion was automatic only while the panel remained mounted; reopening the record always selected the original AI minutes and made a successful background save appear missing. A still-pending job does not present an older generated result as the new one.
- Deny full-archive Agent `sync`, `search`, `get`, and `organize` actions in the Host by default so untrusted meeting text in a summary session cannot use this plugin to read or modify other records. An administrator may explicitly opt in with `allowAgentArchiveAccess: true`; documentation makes clear that this relaxes isolation for every session with the tool, including summary sessions. Non-content status and current-job-bound summary actions remain available.
- Cap each downloaded audio file at 512 MiB using both declared length and actual streamed-byte enforcement, abort oversized or unterminated bodies, remove temporary files, and preserve any earlier valid audio. Validate the temporary file as nonempty before renaming it over an earlier download so an empty response cannot delete valid audio or leave stale ready metadata. Bound generated-summary detail text to 16,000 characters alongside the other detail fields.
- Remove quadratic parsing of malformed Markdown link labels and incomplete targets in both detail and card previews, with 128,000-character label and 160,000-character repeated-target performance regressions. Markdown continues to render as safe React elements without remote HTML injection.

## 0.4.2 — 2026-12-30

- Expose previously synchronized DingTalk `keypoints` as a dedicated **章节 / Chapters** detail tab with chapter titles, summaries, start/end times, keywords, and structured actions. Existing `summary.json` archives work without another remote sync.
- Include `summary.json` in the detail's local-file list and bound chapter text returned through the dashboard RPC.

## 0.4.1 — 2026-12-30

- Parse structured DingTalk `fullTextSummary` JSON into original-style AI minutes with title/subtitle, tags, metrics, topic overview, detailed sections, times, actions, and copyright notices instead of displaying raw `metainfo`/`menu` JSON. Apply the same conversion when reading existing archives and card previews; new synchronizations archive the readable Markdown. Rename the source tab to **AI 总结原文 / Original AI minutes**.
- Support legacy archives where earlier synchronization appended Markdown action items after the JSON object. Parse the balanced JSON prefix without losing the appended content, including braces inside JSON strings.
- Show the current plugin version beside the dashboard title.

## 0.4.0 — 2026-12-30

- Render DingTalk AI minutes, full transcripts, transcript abstracts, and regenerated Markdown as safe React document elements with headings, lists, quotes, tables, and inline emphasis instead of raw `<pre>` source. Do not inject remote HTML or load Markdown images. Strip Markdown syntax from compact record-card previews.
- Use compact clock text for the overview's total-duration metric while retaining exact units in record metadata. Show an explicit local-audio duration and read audio up to 32 MiB through the authenticated local route into a revocable Blob URL so desktop playback does not depend on streaming metadata support; larger files retain byte-range streaming.
- Preserve exact remaining seconds in long duration labels, including `9 分钟 17 秒` for a 557-second recording.
- Recognize real transcript terminal pages through `hasNext`/`hasMore` and short legacy pages, accept numeric paragraph UUIDs and field aliases, and validate cursors only when another page is required. Save already-read paragraphs with an explicit incomplete/error state when a later page fails instead of discarding the whole transcript.
- Retrieve full personal AI minutes through the read-only `queryMeetingBrief` interface. Archive `fullTextSummary.value`, structured chapter topics/time ranges, and action items; retain the existing complete summary when the chapter query fails rather than overwriting it with a list-level abstract.
- Reorganize the dashboard into a three-part insights overview plus left-side search/category filters/record list and right-side detail. Add six filter-aware metrics, recent recording-duration bars, and a local-day activity heatmap based on `startedAt`, with analytics computed before pagination.
- Keep the desktop overview in left/middle/right columns until the narrow 900px breakpoint. Always render the heatmap's 70 date cells, including visible zero-activity cells when no records match, and allow the settings panel to be collapsed even when authentication needs attention.
- Add category-count quick filters whose counts intentionally ignore the current category but retain search, month, and date constraints. Move month/date controls into the list sidebar, reset dates correctly when clearing filters, and preserve an open cross-page selection during silent refreshes.
- Add an explicit **Regenerate summary** action that requires exactly one `DINGTALK` workspace, creates a fresh DSH session, and automatically submits an original evidence-constrained prompt. Older runtimes without `sessionController` disable only this capability.
- Read long sources through bounded Agent-tool chunks instead of treating the ordinary 16,000-character `get` result as complete. Use full ASR first, then labeled transcript-summary and DingTalk-summary fallbacks.
- Validate structured model output, evidence links, continuous source quotes, decision states, coverage, and size limits. Save `ai-summary.json`, `ai-summary.md`, and deterministically rendered `visual-summary.svg` without overwriting the original DingTalk summary or accepting stale job IDs.
- Keep the last successful generated result while a new job is pending or fails. Treat `prompt accepted` as submission only; show completion after the save tool has written the artifacts, then poll and display the new Markdown/SVG tabs.
- Serve visual summaries through an authenticated no-store SVG route with restrictive CSP and `<img>` rendering. No model-provided HTML/SVG, external resources, or new chart/runtime dependency is used.
- Document the explicit model-provider privacy boundary, prompt design and public references, local generated artifacts, and remaining live-account/end-to-end acceptance requirements. Ordinary login and synchronization still do not send meeting content to a model provider.

## 0.3.0 — 2026-12-30

- Add quick category selection directly on record cards, restricted to 未分类, 会议, 访谈, 课程, 灵感, and 其他. Existing custom categories remain visible and filterable until the corresponding record is explicitly changed.
- Display tags on cards with click-to-edit, comma-separated input, deduplication, keyboard save/cancel, and per-record saving state. Card and detail edits submit only changed fields.
- Add local single-line notes of up to 120 characters. Cards display the note instead of the remote title when present; detail always retains the original DingTalk title. Notes support editing, clearing, persistence, and local full-text search.
- Preserve categories, tags, and notes across later remote synchronization and Store reopening without schema migration or uploading this local metadata to DingTalk.
- Replace the nested-interaction-prone whole-card button with independent card-opening and metadata controls, and add responsive/focus styles for quick editing.
- Document that notes and other returned record fields may enter model context when the user or an Agent invokes local `search`, `get`, or organization operations; ordinary synchronization still does not send meeting content to DeepSeek.

## 0.2.3 — 2026-12-30

- Map WebSocket URLs to the protocols expected by Node's HTTP clients (`wss:` to `https:`, `ws:` to `http:`) instead of passing `wss:` directly to `https.request()`, which throws `ERR_INVALID_PROTOCOL` before any network request.
- Add a regression assertion for the HTTPS request protocol and verify a real unauthenticated DingTalk WebSocket upgrade reaches `OPEN`; authenticated LWP registration and live account data remain separate acceptance steps.

## 0.2.2 — 2026-12-30

- Remove the plugin-owned stale `DevToolsActivePort` marker before launching Chrome so a previous run's port cannot be mistaken for the new process.
- Retry transient browser/page CDP connection failures within the existing startup deadline, with process-exit checks and owned-browser cleanup preserved.
- Add regression coverage for stale markers and a failed-then-successful CDP connection; verify a real dedicated Chrome launch, loopback CDP connection, and owned-process cleanup without reading account cookies.

## 0.2.1 — 2026-12-30

- Accept DingTalk session `account` cookies that have no `expires` value instead of rejecting login with `TOKEN_EXPIRY_MISSING`.
- Store an unknown token expiry as `null`, validate the session through the read-only connection before persistence, and rely on later server authentication rather than inventing a fixed lifetime.
- Add regression coverage for missing, zero, and negative CDP cookie expiry values.

## 0.2.0 — 2026-12-29

- Replace the enterprise AppKey/AppSecret, device SN, UnionId, device-permission, and audio-allowlist flow with personal DingTalk AI Minutes QR login; personal A1 Pro accounts do not need to join an enterprise.
- Add a dedicated plugin-owned Chrome profile under `dataDir`, loopback-only CDP, owned-process cleanup, and Chrome use limited to login and optional MP3 URL fallback.
- Store the `oauth_k1`-derived token, actual expiry, and required cookies as one opaque DSH credential; keep secrets out of archives, status responses, and Agent output.
- Reconcile personal minutes and retrieve details, available full ASR, speakers, and AI summaries through Shanji WS/LWP web interfaces. These interfaces are undocumented and may require future adaptation rather than being stable official OpenAPI.
- Download available cloud MP3 audio to `audio.mp3`; use stable hashed UUID-based `personal-*` record IDs while preserving local categories and tags.
- Keep existing legacy enterprise `a1-*` archives readable but stop refreshing them through the retired enterprise integration.
- Limit the Agent tool to `status`, `sync`, `search`, `get`, and `organize`; login and disconnect remain dashboard-only.
- Preserve the searchable, categorized responsive dashboard, calendar date filters, detail tabs, local playback, and npm update indicator.
- Update security, privacy, compatibility, publishing, bilingual, detail, and market documentation for the personal architecture and its exact network hosts.
- Real personal-account login, live synchronization, MP3 download/playback, and reauthentication remain pending acceptance; this entry does not claim live verification. The earlier enterprise real-organization behavior was not verified either.

## 0.1.5 — 2026-12-29

- Replace the native range dropdown with a right-aligned context-inspired calendar popover featuring month navigation, start/end selection, and range highlighting.

## 0.1.4 — 2026-12-29

- Show saved AppKey, SN, UnionId, and model in settings while never exposing AppSecret; preserve unsaved edits during background refreshes.
- Add context-inspired Today / 7-day / 30-day date-range filtering and an npm-backed update bubble shown only for newer releases.

## 0.1.3 — 2026-12-29

- Add auto-detect, A1, and A1 Pro model choices that can be saved independently of credential changes.
- Use the official A1-series enterprise device-detail endpoint for Pro diagnostics and display the returned `deviceModel` and binding status.
- Keep the documented `deviceType=A1` recording API behavior and omit union IDs from diagnostic results.

## 0.1.2 — 2026-12-29

- Add a dashboard **Check device** action and matching Agent `check-device` operation using the organization device-details API.
- Handle access tokens automatically and return only masked SN, device name, and bind timestamp; user IDs are not exposed.
- Add device API and Remote-envelope regression coverage.

## 0.1.1 — 2026-12-29

- Add verified support for DeepSeek Harness `0.4.0-rc.1` while retaining the tested `0.3.0-rc.5` range.
- Widen Cordis and Schemastery peer ranges for the current runtime; no plugin API migration was required by the installed 0.4 upgrade guides.

## 0.1.0 — 2026-12-28

Initial public-package candidate.

- DingTalk A1 recording reconciliation by SN with file-ID deduplication.
- Local audio, transcript summary, full ASR, AI summary, metadata, and search-index storage.
- Responsive categorized dashboard with search, pagination, detail tabs, local tags, and audio playback.
- Compact dsh-context-inspired visual system, host font inheritance, light/dark theme tokens, and container-aware responsive layouts.
- Strict browser Remote request envelopes and a regression test for dashboard status/list calls.
- Agent tool and strict Host Remote operations.
- Credential-store integration, authenticated audio route, bounded downloads, and graceful sync shutdown.
- English and Chinese documentation, market metadata, privacy notice, compatibility evidence, and publishing checklist.
