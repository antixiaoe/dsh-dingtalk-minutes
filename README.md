# DingTalk Minutes for DeepSeek Harness

English | [中文](README.zh.md)

![Workflow illustration for archiving recordings, transcripts, and summaries locally](docs/preview.png)

An unofficial community plugin for archiving personal DingTalk AI Minutes cloud audio, available transcripts, and AI summaries into a local, searchable, categorized dashboard.

> Not affiliated with or endorsed by DingTalk, Alibaba, or DeepSeek. The image is a workflow illustration, not a screenshot of real meeting data.
>
> **Verification status:** a real personal account synchronized three records with ready audio, transcripts, and AI summaries. Real desktop MP3 playback and reauthentication remain pending. Real DSH summary sessions have saved all three generated artifacts from both a synthetic DingTalk-AI-summary fallback and a real 5,702-character full-ASR source; long multi-chunk model sessions remain unverified.

## Features

- Connect a personal DingTalk account by scanning a QR code in a dedicated Chrome window. No enterprise AppKey/AppSecret, device SN, operator UnionId, OpenAPI permissions, or audio allowlist is used.
- Synchronize the personal minutes list, details, available full ASR, speakers, and AI summaries through the Shanji web account's WebSocket/LWP interfaces. Structured JSON full-text minutes are rendered as **Original AI minutes** with titles, tags, topic overviews, detailed sections, and actions rather than raw technical fields; existing archives are converted when read.
- Download an available cloud MP3 to the local archive. Chrome is used for QR login and only as an optional fallback when the detail response does not provide an MP3 URL; routine synchronization uses WS/LWP.
- Keep the opaque `oauth_k1` session and required cookies in the DSH credential store, never in the archive, status responses, or Agent output.
- Search full text and filter by month, category, or a calendar date range with month navigation, custom start/end dates, and Today / 7-day / 30-day shortcuts.
- Select one of six fixed local categories directly on a card: Uncategorized, Meeting, Interview, Course, Inspiration, or Other. Existing custom categories remain visible and filterable until that record is explicitly changed.
- Display and click-to-edit comma-separated tags on cards. Add or edit a single-line note of up to 120 characters beside the title; the card displays the note when present, while detail always retains the original DingTalk title. Notes can be cleared and included in local full-text search.
- Categories, tags, and notes are local-only organization data. Later synchronization preserves them and does not upload them to DingTalk.
- Browse a responsive dashboard with an insights overview, left-side search/category filters/record list, and right-side detail. Six metrics, recent-duration bars, and the daily activity heatmap follow the current filters and aggregate by recording start time, not sync time.
- Explicitly select **Regenerate summary** in detail to create a fresh session in the unique workspace titled `DINGTALK`. The Host submits an evidence-constrained prompt; Agent tools read the source in chunks and save `ai-summary.json`, `ai-summary.md`, and a deterministically rendered `visual-summary.svg` without overwriting the original `summary.md`.
- Summary sources fall back from full ASR to transcript summary and then the DingTalk AI summary, with the actual source labeled. A fallback is never presented as full recording understanding. Only this explicit user action sends the selected record into the current DSH model context.
- Show an update bubble only when npm publishes a newer version.
- Use the `dingtalk_minutes` Agent tool for non-content `status` and job-bound `read-summary-source` / `save-summary` actions by default. Full-archive `sync`, `search`, `get`, and `organize` are disabled unless the administrator explicitly sets `allowAgentArchiveAccess: true`; enabling them allows any session with this tool, including a summary session exposed to untrusted transcript text, to read or change the archive. Login, cancellation, and disconnect remain dashboard-only user actions.
- Continue reading existing legacy enterprise `a1-*` archives. Version 0.4.0 does not refresh those records or use the former enterprise credentials.

A personal A1 Pro cannot join an enterprise; the personal web-account flow replaces the former enterprise-device integration. This is a personal interoperability solution based on undocumented web interfaces, not stable official OpenAPI. DingTalk interface changes can break synchronization and may require plugin adaptation.

## Requirements

- Node.js 22 or newer.
- DSH `^0.4.0-rc.1`. The current personal workflow and mandatory workspace client injection are tested on this line; DSH 0.3 is not declared for this release.
- Google Chrome for login and the optional MP3 URL fallback. The current launcher targets `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` on macOS; other installations and platforms require adaptation and remain unverified.
- A personal DingTalk account with access to the AI Minutes you intend to archive.

## Install

- **Public GitHub source:** run `dsh plugin --profile desktop add git+https://github.com/antixiaoe/dsh-dingtalk-minutes.git#v0.4.3` for the pinned release, or choose **Plugins → Add plugin** and enter the repository URL. A clean DSH profile has installed and activated the public `v0.4.3` source tag successfully.
- **Reviewed tarball:** install `dsh-dingtalk-minutes-0.4.3.tgz` with `dsh plugin --profile desktop add /path/to/dsh-dingtalk-minutes-0.4.3.tgz`, or choose this source directory through **Plugins → Add plugin** for local development. The npm package name is not currently published; community catalog submission is tracked in the [publishing checklist](PUBLISHING.md).

Open **DingTalk minutes** in the left sidebar after activation.

## Connect and synchronize

1. Select **Connect DingTalk** in the settings card. A plugin-owned Chrome window opens the Shanji minutes page.
2. Scan the QR code with your personal DingTalk account and keep the window open while the plugin validates the session. You can cancel from the dashboard. The plugin closes only the Chrome process it launched.
3. Select **Sync now** to reconcile the personal minutes list and download available text and MP3 content. Automatic synchronization runs only while the plugin is enabled and the DSH Host is running; it is not a system background service.
4. Search or filter the list, then open a record to inspect its original AI minutes, chapter titles/summaries/time ranges, available full transcript, metadata, and downloaded audio. The Chapters tab reads the existing `summary.json`, so previously synchronized archives do not require another remote sync.
5. Select a category directly on a card, click its tag area to edit tags, or use the note button beside its title. A card displays its note when present; detail still shows the original DingTalk title and can edit the same local fields. Press Enter to save inline input or Escape to cancel. Subsequent synchronization preserves this organization metadata.
6. To reorganize a record, select **Regenerate summary** in detail. Exactly one workspace titled `DINGTALK` must exist. The plugin creates a fresh session rather than reusing a conversation or overwriting a draft. `prompt accepted` means only that the prompt was accepted; the UI reports completion only after the Agent save tool has validated and written all three local artifacts.
7. Open **Regenerated** and **Visual summary** to inspect the results. Long sources are read in chunks, and every core point, topic, decision, action item, and open question must cite continuous source text. Reopening a record with a saved generated result selects **Regenerated** directly, including after the panel was unmounted while viewing the DSH session; **Original AI minutes** remains available as a separate tab. See the [summary-prompt design and references](docs/SUMMARY_PROMPT.md).

Reauthentication follows the actual expiry of the `oauth_k1` token inside the `.dingtalk.com` `account` cookie when DingTalk provides one. A session cookie may have no expiry; the plugin records that as unknown and relies on read-only connection validation and subsequent server authentication instead of inventing a fixed lifetime. DingTalk can change the lifetime or invalidate a session at any time. When login expires, reconnect from the dashboard; the existing local archive remains readable. **Disconnect** removes the saved personal-session credential but retains the archive.

## Local data

The default directory is `~/.dsh/dingtalk-minutes`; set `dataDir` to use another local directory.

```text
index.json
browser-profile/          # Sensitive dedicated Chrome login state
records/
  personal-<hashed-uuid>/
    metadata.json
    audio.mp3             # When a cloud MP3 was downloaded
    summary.md            # Available AI summary
    summary.json          # Structured summary and keywords
    transcript.md         # Available full ASR
    transcript.json       # ASR paragraphs, speakers, and time fields
    transcript-summary.md # Available transcript abstract
    ai-summary.json       # Explicitly regenerated structured summary and evidence
    ai-summary.md         # Explicitly regenerated Markdown summary
    visual-summary.svg    # Deterministically rendered visual summary
  a1-<legacy-id>/         # Existing enterprise archive: readable, not refreshed
```

Personal record IDs are stable hashes of DingTalk UUIDs; raw UUIDs are not used as directory names. Personal audio is stored as `audio.mp3`. Legacy records retain their existing paths and formats.

The archive and dedicated browser profile contain sensitive meeting or login data. Protect the entire `dataDir`. Audio and visual-summary routes require an authenticated Harness Peer and resolve only known record IDs. Audio downloads are capped at 512 MiB per file against both declared and actual streamed bytes; overflow aborts the stream and removes the temporary file without replacing an earlier archive. Empty temporary files are rejected before replacement as well. Audio supports HTTP Range playback; SVG uses no-store and a restrictive CSP and is displayed through `<img>`. The plugin does not open an anonymous public media service.

## Network access

| Destination | Purpose |
| --- | --- |
| `shanji.dingtalk.com` | Personal web login, minutes pages, and optional browser-based MP3 URL discovery. |
| `webalfa-cm3.dingtalk.com` | Authenticated WS/LWP list, detail, and transcript requests. |
| `mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com` | HTTPS download of cloud MP3 files. |
| `registry.npmjs.org` | Public latest-version metadata only; no account, meeting, or archive data is included. |
| `127.0.0.1` on an ephemeral port | Loopback-only Chrome DevTools Protocol connection to the plugin-owned browser. |
| The configured DSH model provider | Only after the user explicitly selects **Regenerate summary**, through a new DSH session for the selected record. Ordinary login and plugin synchronization never invoke it. If full-archive Agent access is explicitly enabled and an Agent invokes those actions, returned record fields also enter that session's model context. The actual provider and destination depend on the user's DSH model configuration. |

There is no telemetry or analytics, and the plugin does not send meeting content to DeepSeek during login or synchronization. See [Security and privacy](SECURITY.md) and the [Privacy notice](PRIVACY.md).

## Configuration

```yaml
- insert:
    - id: dingtalk-minutes
      name: 'dsh-dingtalk-minutes'
      config:
        dataDir: ''
        autoSync: true
        allowAgentArchiveAccess: false
        pollIntervalMinutes: 5
        requestTimeoutMs: 20000
```

`initialLookbackDays`, `audioUrlTemplate`, enterprise credentials, device model settings, and audio-allowlist handling from 0.1.x are not part of the 0.4.0 personal flow.

## Important limitations

- The web interfaces are undocumented and may change without notice. Availability of a summary, full transcript, or MP3 depends on what DingTalk has generated and makes visible to the account.
- An AI summary is not a verbatim transcript; the dashboard and archive keep content kinds distinct.
- Regeneration requires DSH `sessionController` and the workspace Client capabilities present in the declared `^0.4.0-rc.1` range. Other DSH lines are not declared for this release. If the Host capability is unavailable at runtime, the summary action reports that limitation rather than sending source text elsewhere.
- Zero or multiple `DINGTALK` workspaces cancel the operation to avoid selecting the wrong destination. The new session remains subject to the configured model provider's context limits, tool behavior, and privacy policy. Quote validation prevents fabricated continuous quotations but cannot prove every inference; review important conclusions.
- A failed job does not clear the previous successful result, and stale job IDs cannot overwrite newer work. Original DingTalk summaries, full ASR, and transcript abstracts remain independent.
- A missing or expired session prevents remote refresh but does not remove local records.
- Real desktop MP3 playback, session expiry, logout/revocation, and reauthentication remain pending. The earlier enterprise implementation also was not verified against a real organization or device.
- Automated tests use simulated DingTalk responses and temporary directories; they do not establish live service compatibility.

## Development checks

Requires Node.js 22 or newer.

```sh
npm run check
npm test
npm pack --dry-run
```

After installation, an Agent can call `dingtalk_minutes` with `status`. `remoteReady` reports strict dashboard RPC registration, while top-level `configured` and `auth.authenticated`, `auth.authState`, and `auth.expiresAt` describe the personal session without returning its token or cookies.

More information: [Compatibility evidence](COMPATIBILITY.md) · [Changelog](CHANGELOG.md) · [Publishing checklist](PUBLISHING.md).
