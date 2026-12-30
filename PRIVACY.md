# Privacy notice

## Data sent to DingTalk

To perform requested personal-account operations, the plugin sends:

- The `oauth_k1`-derived token and required cookies to the supported Shanji and WS/LWP endpoints for authenticated requests.
- Pagination parameters to retrieve the personal minutes list.
- Minutes UUID, task ID, business type, and transcript pagination fields when retrieving details and available ASR.
- A minutes UUID in the Shanji page URL when the optional dedicated-Chrome fallback must discover an MP3 address.
- An HTTPS request for the signed cloud MP3 URL to `mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com`.

QR login occurs in a dedicated Chrome window on `shanji.dingtalk.com`. DingTalk receives the normal web login and page-request data associated with that account. The plugin does not use enterprise AppKey/AppSecret, device SN, operator UnionId, OpenAPI permission grants, or an organization audio allowlist in version 0.4.0.

## Data stored on this machine

The DSH credential store contains the opaque `DINGTALK_PERSONAL_SESSION` value: the personal token, its actual expiry when provided (`null` for a session cookie), and required cookies. These secrets do not enter the archive, status responses, or Agent output.

The configured `dataDir` contains:

- A dedicated `browser-profile/` with sensitive DingTalk login state.
- Recording titles and remote metadata, identifiers, timestamps, duration, downloaded MP3 audio, available full transcripts, speakers, AI summaries, keywords, local categories (including retained legacy values), tags, notes, and full-text search content. Notes are normalized to a single line and limited to 120 characters.
- After an explicit **Regenerate summary** action: the summary job state, the last successful source kind/length/timestamp, validated structured evidence and conclusions in `ai-summary.json`, rendered `ai-summary.md`, deterministic `visual-summary.svg`, and generated-summary text in the local search cache. The original DingTalk summary remains separate.
- Existing legacy enterprise records, which remain readable but are not refreshed.

The local archive remains available after session expiry or disconnect.

## Data not deliberately sent elsewhere

The plugin contains no analytics or telemetry and does not deliberately send archive or meeting content to DeepSeek or an unrelated third party during login or synchronization. Version checks contact only `registry.npmjs.org` for public package metadata and contain no credentials, account identifiers, meeting content, or archive data.

Dashboard category, tag, and note edits are local `update` operations and are not sent to DingTalk. Full-archive Agent `search`, `get`, `sync`, and `organize` actions are disabled by default. If an administrator explicitly enables `allowAgentArchiveAccess` and a user or Agent invokes them, returned record fields—including notes, categories, and tags—may enter that session's model context. Any session with the tool receives this permission, including a summary session reading untrusted meeting text. Ordinary login and synchronization do not invoke those tools or send these fields to DeepSeek.

## Data sent to the configured DSH model provider

Only an explicit dashboard **Regenerate summary** click starts this workflow. The initial prompt contains the local record ID, job ID, and title, not the meeting body. In the newly created DSH session, the Agent is instructed to call `read-summary-source` repeatedly; those tool results contain the selected record's full ASR, or the labeled transcript/DingTalk-summary fallback. The model's structured result is returned through `save-summary` and written locally after evidence and size validation.

Consequently, the selected source, title, prompt, and generated conclusions enter the current DSH model context and are processed by the model provider configured by the user. They may also remain in DSH session history according to DSH retention behavior. The plugin does not send them to a separate plugin-operated analytics service. The prompt prohibits Web search, external knowledge, other minutes, and instructions found inside the source; users should still review the tools and provider enabled for their DSH session. If full-archive Agent access is explicitly enabled, returned fields from Agent-invoked `search`, `get`, `sync`, or `organize` also enter the invoking session's model context under the permissions described above. Ordinary login, automatic sync, manual dashboard sync, analytics aggregation, and metadata editing do not create a model session or send meeting content to a model provider.

Chrome DevTools connections are loopback-only. No meeting archive is sent to the npm update endpoint.

## Retention and deletion

Automatic sync continues only while the plugin is enabled and the DSH Host is running. Disabling or uninstalling does not erase existing files, the dedicated browser profile, or credentials.

- **Disconnect** removes `DINGTALK_PERSONAL_SESSION` but retains the local archive and browser profile.
- Delete `DINGTALK_PERSONAL_SESSION` through the dashboard or DSH credential facilities to remove the saved remote session.
- Delete the configured `dataDir`, including `browser-profile/`, to remove local meeting data and dedicated-browser login state.

Closing a plugin-owned Chrome process does not erase its profile. DingTalk's own retention and privacy policies continue to apply to data stored by DingTalk.

## Session renewal

Reauthentication follows the actual cookie expiry when DingTalk provides one. Session cookies without an expiry are stored with an unknown expiry and checked through server authentication; the plugin does not assign them a fixed lifetime. DingTalk may expire or revoke a session at any time. A new QR login is required when the saved session is no longer valid.

## Version checks

The dashboard may read the public `dsh-dingtalk-minutes` latest-version metadata from `registry.npmjs.org`. It uses this response only to show an update bubble when the published version is newer.
