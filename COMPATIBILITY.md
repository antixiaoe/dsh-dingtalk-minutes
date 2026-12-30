# Compatibility evidence

Checked on 2026-12-29. Automated tests and earlier Host-integration checks are not evidence that the undocumented personal DingTalk web interfaces work live.

## Version 0.4.3: generated-summary reopen fix

On 2026-12-30, a real user-initiated summary session using 5,702 characters of full ASR completed successfully after about three and a half minutes. The archive index marked the job `ready`, and `ai-summary.json`, `ai-summary.md`, and `visual-summary.svg` all existed. The corresponding DSH session storage also remained on disk. Diagnostics inspected only record IDs, task timestamps/state, source kind/length, artifact existence, and session-file metadata—not meeting or session content. The missing feedback was therefore a dashboard navigation/refresh problem, not a failed save. Version 0.4.3 selects the saved **Regenerated** tab when the record is reopened after panel unmounting, while a pending job continues to select the original tab rather than presenting an older result as new. Real desktop display of this fix requires the user to restart after installation.

### Security review and release-candidate packaging

On 2026-12-30, the final source passed `npm run check`, all 100 automated tests, and `git diff --check`. Security fixes added a Host-enforced default deny for full-archive Agent `sync`/`search`/`get`/`organize` actions, explicit `allowAgentArchiveAccess` opt-in, 512 MiB declared-and-streamed audio limits including unterminated bodies, nonempty temporary-file validation before replacing earlier audio, generated-summary detail bounds, and linear malformed-Markdown link parsing. Tests cover default denial versus opt-in, current-job summary permissions, oversized/chunked/unterminated/empty audio preserving an earlier file and its ready metadata, and 128,000-character label plus 160,000-character incomplete-target performance bounds. The opt-in intentionally permits every session with the tool to use full-archive actions; it is not represented as retaining single-record isolation.

An independent read-only review confirmed the default archive boundary, streamed audio limits, generated-summary bound, and safe React rendering. Its follow-up synthetic checks confirmed that empty replacements preserve old bytes/metadata and the repaired link paths scale linearly through 320,000 characters, with no remaining verified blocker in those paths. Its related-diff scan found no additional verified credential leakage, path traversal, unsafe authorization forwarding, or secret packaging. This is scoped review evidence, not a guarantee that no vulnerability exists.

`npm pack` produced a 52-file tarball with no bundled runtime dependencies. The extracted package independently passed all 100 shipped tests. The same tarball was reinstalled into the desktop, acceptance, and fresh market-smoke profiles; the installed security-sensitive source files matched the extracted artifact. The smoke profile contained only this plugin dependency plus the standard DSH base/web bundles. Its isolated loopback Host started successfully with no plugin pending/error or fatal log signature, then was stopped without opening a browser or restarting the user's desktop. The profile package manager reports that Cordis, DSH tools/protocol, and Schemastery peers are absent from the profile's own dependency tree; this warning did not prevent activation because the check used the DSH-provided Host runtime. It is not evidence for other DSH versions or a public-registry installation.

The final smoke launcher reported DSH `0.4.0-rc.2`, within the declared `^0.4.0-rc.1` range; earlier integration evidence used `0.4.0-rc.1`. The automated test process used Node.js `v26.14.0`; a separate Node.js 22 runtime was not exercised. Node.js 22 remains the declared minimum because of the APIs used, not because this final suite was run on that exact version.

The public npm name still returned 404, and the public GitHub repository had no `dsh-plugin` topic. No npm publication, GitHub Release, catalog PR, or public one-click installation is claimed. Browser automation for the final security build did not complete, so the earlier browser evidence remains version-specific and final-build visual acceptance is still open. Real desktop audible MP3 playback, cookie expiry/logout/revocation, reauthentication, long multi-chunk model sessions, and user confirmation of the regenerated-tab fix also remain pending.

## Version 0.4.2: chapter view and original minutes

On 2026-12-30, `npm run check`, all 95 automated tests, and `npm pack` passed for 0.4.2. An isolated loopback DSH `0.4.0-rc.1` Host and archive containing only synthetic records verified category-filtered metrics and lists while category-chip counts remained available for switching. Full-text search found unique text from a generated summary, and Clear filters restored the empty query, all categories/months, the default 30-day range, and all three records.

A real DSH session in the unique `DINGTALK` workspace completed a summary job from a 15-character synthetic DingTalk AI summary fallback. The first browser attempt exposed a Host API integration error: direct `sessionController.prompt()` calls in this runtime require a second `AbortSignal`; the fixed implementation passes an unaborted signal and has a regression test. The accepted session then read the source through the Agent tool and saved `ai-summary.json`, `ai-summary.md`, and `visual-summary.svg`. Disk inspection confirmed the actual source kind/length and complete coverage; the original `summary.md` remained unchanged. Detail rendered the generated Markdown and authenticated SVG (1200×1188), and reopening the record showed the saved state. This is evidence for the synthetic summary-fallback workflow only—not for a full-ASR or long multi-chunk model session. The original panel's continuous pending-to-ready notification was not separately accepted.

Browser checks at 1440, 900, 899, 620, and 390px, plus a 560px embedded container at a 1440px viewport, verified the three-part overview, list/detail navigation, generated-summary actions/tabs, and absence of horizontal overflow after the DSH shell's viewport transition settled. These checks exposed and fixed a later `max-width: 1100px` container rule that had overridden the intended single-column overview below 900px. Selecting the synthetic Interview category reduced the list, metrics, bars, and active heat cells to one matching record/day without clearing the other category counts. The authenticated SVG also loaded at 390px. Light/dark token rendering, ArrowLeft tab selection, and focus restoration when returning to the narrow list passed; keyboard behavior from 0.3.0 remains covered by its earlier checks.

Follow-up browser checks confirmed that a 950px-wide desktop container keeps metrics, bars, and heatmap on the same left/middle/right row. The settings panel could be collapsed and removed while the synthetic profile still reported an authentication error. A no-match search produced zero records and retained all 70 zero-activity heat cells as visible 14×14px squares rather than replacing the grid with an empty-state message. Regression coverage prevents the 1100px rules from changing the overview, authentication from forcing settings open, and the heatmap from hiding its zero-data grid.

After the desktop restart, a real personal-account synchronization completed with three discovered records and zero errors. All three audio, transcript, and AI-summary states were ready. Disk inspection found 85, 1, and 223 transcript segments; the longer records had four chapters/two actions and three chapters/three actions respectively. The 557-second record's original AI `summary.md` was 9,779 bytes, its structured summary retained four chapters and two actions, and the list duration remained 557,000ms. This verifies the post-fix live synchronization and archive contents, not the subsequent Markdown/audio-player UI changes.

Read-only real-account response diagnostics on 2026-12-30 confirmed that `minutesParagraphList` uses `hasNext` and numeric paragraph UUIDs; the inspected recording's first page contained 43 paragraphs. A separate `queryMeetingBrief` response contained a 6,044-character `fullTextSummary.value`, four `keypoints`, and two `tingwuActions`. Diagnostics returned field names, types, string lengths, and counts only—not meeting text, tokens, cookies, or signed media URLs. Regression tests use synthetic content with the same shapes. Protocol diagnostics alone were not treated as synchronization evidence; the completed archive verification above is the acceptance baseline for subsequent UI work.

Follow-up isolated UI checks used synthetic content only. DingTalk AI minutes rendered as structured headings, lists, a quote, and a table rather than raw Markdown markers. After installing and restarting the final package, record-card previews contained plain text without raw heading, bold, or table-delimiter syntax. The compact overview duration rendered as `1:44` at 16px with no horizontal overflow. At a fixed 390px plugin container, the root, Markdown body, and table wrapper had no horizontal overflow and the independent audio label showed `总时长: 0:09`. A synthetic nine-second MP3 loaded through the authenticated local route into a Blob URL and reached `loadedmetadata`, `loadeddata`, and `canplay` with a nine-second media duration and no media error after the background tab was focused. Programmatic playback without a user gesture was rejected by browser autoplay policy, so audible playback was not accepted by this check.

Structured `fullTextSummary` handling was then verified with synthetic `metainfo`, `menu`, detailed sections, times, actions, and copyright fields. Regression tests confirm that technical IDs and raw JSON keys are omitted, ordinary Markdown and unrecognized JSON remain unchanged, new synchronization writes readable Markdown, and an existing raw archive is converted for detail/card display without rewriting its original file. A further legacy case covers a balanced JSON object followed by appended Markdown action items, including escaped quotes and braces inside JSON strings. In the isolated 0.4.1 browser, the panel showed `v0.4.1` beside the title and the **AI 总结原文** tab with one main title, a topic overview, two detailed sections, five subheadings, time ranges, and both structured and legacy-appended action items; neither the detail nor card preview contained raw JSON, and the root had no horizontal overflow. Real archived records have not been read as test artifacts, so their post-restart display remains a user acceptance step.

The isolated 0.4.2 browser then read the same synthetic archive's existing `summary.json` without another remote request. The title badge showed `v0.4.2`; the independent **章节** tab rendered two chapter headings, both start/end ranges, chapter summaries, keywords, and a structured action with its assignee. The active panel contained no raw JSON, chapter UUIDs, or other synthetic technical IDs, and the plugin root had no horizontal overflow. Expanding the local file list showed both the **章节数据** label and its `summary.json` path. This verifies display of previously archived chapter data; real-record chapter display in the user's desktop remains a post-restart acceptance step.

Real personal-account MP3 playback in the desktop UI, cookie expiry, logout/revocation, and reauthentication remain pending. No real meeting content was copied into automated tests or this document.

## Version 0.3.0: local card organization

On 2026-12-30, `npm run check`, all 59 automated tests, and `npm pack` passed for 0.3.0. An isolated loopback DSH `0.4.0-rc.1` Host rendered a fresh archive containing only synthetic records. Browser checks verified fixed-category selection, legacy-category retention and removal after explicit replacement, visible/deduplicated tags, note add/edit/clear, note search, original-title detail behavior, detail partial updates, Enter save, Escape cancellation, and trigger-focus restoration. A stopped-Host save failure retained the open editor and draft without persisting it. A delayed update fetch confirmed that pending state disables only the saving card. Saved metadata survived an actual Host restart, and a synthetic remote upsert preserved category, tags, and note while updating the remote title.

Desktop, 900px, 620px, and 390px layouts had no horizontal overflow; the 620px inline editor wrapped its actions, narrow-screen list navigation worked, and no interactive controls were nested inside the card-opening button. These checks used no real meeting content and made no DingTalk synchronization requests. They do not establish live personal DingTalk compatibility or activation in the existing desktop profile, which still requires a complete desktop restart by the user.

## Version 0.2.3: Node WebSocket protocol mapping fix

The next real validation attempt on 2026-12-30 failed with `Unable to connect to DingTalk LWP`. TCP/HTTPS connectivity and an unauthenticated curl upgrade to the DingTalk endpoint succeeded, while the plugin client failed before sending a request: `https.request()` rejects `protocol: 'wss:'` with `ERR_INVALID_PROTOCOL`. Version 0.2.3 maps `wss:` to `https:` (and `ws:` to `http:`). The exact plugin WebSocket client then completed a real unauthenticated DingTalk upgrade and reached `OPEN`. No token, Cookie, registration response, or meeting data was used in this network check; authenticated LWP acceptance remains pending.

## Version 0.2.2: Chrome DevTools startup race fix

A subsequent real login attempt on 2026-12-30 failed with `Could not connect to Chrome DevTools`. The acceptance profile's `DevToolsActivePort` still contained the previous day's marker, and the launcher read it before the new Chrome process could write its own port. Version 0.2.2 removes the plugin-owned stale marker before launch and retries transient browser/page CDP connections within the startup deadline. A real dedicated Google Chrome launch then connected successfully through loopback CDP and closed only its owned process; this check did not read account cookies or claim live login/sync acceptance.

## Version 0.2.1: session-cookie login fix

A real login attempt on 2026-12-30 exposed `TOKEN_EXPIRY_MISSING`: DingTalk returned an `account` session cookie without an expiry. Version 0.2.1 accepts that cookie, stores its expiry as unknown, and still requires read-only server validation before saving the credential. Automated regression tests cover missing, zero, and negative CDP expiry values. Successful live login and synchronization remain pending; this fix is not evidence that the server accepted the session.

## Version 0.2.0: real acceptance pending

The following have **not** been verified with a real personal DingTalk account and must remain described as pending:

- QR login in the dedicated Chrome window, extraction and persistence of `oauth_k1` and required cookies, disconnect, and credential redaction in the actual DSH UI.
- Live Shanji WS/LWP list pagination, details, available full ASR, speakers, AI summaries, and incremental reconciliation.
- Direct cloud MP3 discovery/download, optional Chrome MP3 URL fallback, local `audio.mp3` playback, and behavior when DingTalk has not generated audio or text.
- Real cookie expiry, logout/revocation, and reauthentication. Roughly monthly renewal is reference experience only, not a guaranteed DingTalk lifetime.
- Upgrade behavior with an existing legacy enterprise archive, including continued readability and absence of enterprise refresh.
- Agent operations, keyboard interaction, and activation after restarting the existing desktop profile with 0.2.0. The isolated web-Host checks below do not cover these remaining items.
- Chrome installations outside the current macOS `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` launcher path and non-macOS platforms.

Automated tests use simulated DingTalk responses, mock browser transports, and temporary directories. They cannot establish live personal login, sync, or MP3 compatibility. Run `npm run check`, `npm test`, and `npm pack --dry-run` against the exact release artifact, but keep the real-acceptance items above open until separately exercised.

## Partially verified on 2026-12-29

Using an isolated loopback DSH `0.4.0-rc.1` web profile on macOS and a separate archive directory, the 0.2.0 package installed and activated, its strict dashboard RPC rendered the panel, and the logged-out state remained idle rather than triggering synchronization errors. Clicking **Connect DingTalk** launched the dedicated loopback-CDP Chrome profile and displayed the waiting-for-QR state. No QR scan was completed; after the two-minute timeout, the plugin closed its owned Chrome process and did not store `DINGTALK_PERSONAL_SESSION`.

These checks verify only installation, initial dashboard behavior, login startup, timeout, and owned-browser cleanup. They do not verify a real DingTalk account, WS/LWP responses, audio, persistence across restart, or the existing desktop profile.

## Earlier Host-integration evidence (0.1.x baseline)

These checks were verified for earlier enterprise-era packages and provide Host-integration baseline evidence only; they do not verify the 0.2.0 personal flow:

- DeepSeek Harness `0.3.0-rc.5` and `0.4.0-rc.1` on macOS, including Host plugin activation, strict Remote registration, and connected Web GUI registrations.
- Local npm artifacts through `dsh-dingtalk-minutes-0.1.5.tgz` installed and activated through the DSH plugin manager; public 0.2.0 registry installation is not covered.
- The earlier `dingtalk_minutes` Agent registration and status/search operations, dashboard list/detail calls, local organization, and authenticated audio-range handling.
- Node.js syntax and simulated automated tests for the corresponding earlier code. The current personal implementation has different modules and acceptance requirements.

Those earlier checks covered DSH `0.3.0-rc.5` and `0.4.0-rc.1` only for the former 0.1.x enterprise baseline. The current 0.4.3 personal workflow declares only `^0.4.0-rc.1`; DSH 0.3 support is not claimed with the new mandatory workspace Client injection. Node.js 22 or newer is required, including its global WebSocket support. Compatibility with later DSH major versions must be tested before widening the range.

## Former enterprise flow: never live-verified

The retired 0.1.x enterprise implementation also lacked real-organization acceptance. In particular, enterprise authentication and permission grants, device SN visibility, A1 Pro behavior with `deviceType=A1`, organization-allowlisted audio download, UnionId-based full ASR access, and assistant `openFileId` mapping were not verified against a real organization or device.

Version 0.2.0 no longer refreshes that integration. Existing `a1-*` local records are retained for reading only; no claim is made that the former enterprise remote behavior was validated.
