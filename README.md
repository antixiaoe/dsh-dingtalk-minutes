# DingTalk Minutes for DeepSeek Harness

English | [中文](README.zh.md)

**Bring your DingTalk A1 Pro recordings home to your local library.**

Stop exporting recordings one by one. After audio is uploaded to your personal DingTalk AI Minutes account, this DeepSeek Harness plugin can synchronize cloud MP3s, full transcripts, chapters, and AI summaries into a searchable, organized, private library on your computer.

**Works with a personal account: no enterprise organization, AppKey/AppSecret, or enterprise OpenAPI grant is required.**

![Workflow for automatically archiving DingTalk A1 Pro recordings, transcripts, and AI summaries locally](docs/preview.png)

*Workflow illustration with no real meeting data. This is an unofficial community project, not affiliated with or endorsed by DingTalk, Alibaba, or DeepSeek.*

## Why DingTalk Minutes

- **Skip manual exports**: while DSH is running, automatically check for uploaded recordings every five minutes by default.
- **Archive the whole record**: keep the original MP3, transcript, speakers, chapters, actions, and DingTalk AI summary together—not just another text export.
- **Find anything locally**: search full text, filter by month/date/category, and edit categories, tags, and notes directly on record cards.
- **Keep control of your data**: archives stay on your computer, account credentials use the DSH credential store, and the plugin has no telemetry service.
- **Turn recordings into reusable knowledge**: explicitly regenerate a summary whenever needed, producing fresh Markdown and a visual summary without overwriting the original.
- **Avoid repeat downloads**: unchanged text and ready audio are skipped by fingerprint instead of downloading the whole library again on every run.

## Get started in three steps

### 1. Install the plugin

In DSH, choose **Plugins → Add plugin** and enter:

```text
https://github.com/antixiaoe/dsh-dingtalk-minutes
```

Or use the CLI:

```sh
dsh plugin --profile desktop add git+https://github.com/antixiaoe/dsh-dingtalk-minutes.git
```

After activation, open **DingTalk minutes** in the left sidebar.

### 2. Connect your personal account

Select **Connect DingTalk** in the plugin settings and scan the QR code with your personal DingTalk account. Login uses a dedicated plugin-owned Chrome window; it does not take over your everyday browser or require an enterprise administrator.

### 3. Synchronize your recordings

Select **Sync now**. While the plugin is enabled and DSH is running, it checks your personal minutes list at the configured interval. It is not a system-level background service and does not continue after DSH exits.

Open a record to inspect its local audio, original AI minutes, chapters, full transcript, speakers, and archived files.

## Make recordings useful long after the meeting

### Search and organize

- Search titles, transcripts, summaries, regenerated summaries, tags, and notes.
- Use six fixed local categories: Uncategorized, Meeting, Interview, Course, Inspiration, and Other. Existing custom categories remain until that record is explicitly changed.
- Edit tags and notes directly on cards. A card shows its note when present, while detail always retains the original DingTalk title.
- Filter by month or calendar date range, with linked metrics, recent-duration bars, and an activity heatmap that follow the current filters.

### Keep the original material

```text
index.json
browser-profile/          # Sensitive dedicated Chrome login state
records/
  personal-<hashed-uuid>/
    metadata.json
    audio.mp3             # Cloud MP3
    summary.md            # Readable DingTalk AI summary
    summary.json          # Structured chapters, keywords, and actions
    transcript.md         # Full transcript
    transcript.json       # Paragraphs, speakers, and timing fields
    transcript-summary.md # Transcript abstract
    ai-summary.json       # Explicitly regenerated structured result
    ai-summary.md         # Explicitly regenerated Markdown
    visual-summary.svg    # Locally rendered visual summary
  a1-<legacy-id>/         # Legacy enterprise archive: readable, not refreshed
```

The default directory is `~/.dsh/dingtalk-minutes`; change it with `dataDir`. Personal record IDs are stable hashes of DingTalk UUIDs rather than the raw UUIDs.

### Regenerate when you need a different perspective

Select **Regenerate summary** in detail. The plugin creates a fresh session in the unique workspace titled `DINGTALK`, reads full ASR first, and produces:

- `ai-summary.md`: a new written summary;
- `ai-summary.json`: conclusions, topics, decisions, actions, open questions, and evidence;
- `visual-summary.svg`: a visual summary rendered locally by the plugin.

Only this explicit action sends the selected record into the current DSH model context. Long sources are read in chunks, and core conclusions must cite continuous source text. The original `summary.md` is never overwritten, and a failed job does not erase the previous successful result.

## Privacy and security

- The `oauth_k1` session and required cookies are written only to the DSH credential store, never to archives, logs, status responses, or Agent output.
- The archive and `browser-profile/` contain sensitive data. Protect the entire `dataDir`.
- Audio and visual-summary routes require an authenticated Harness Peer; no anonymous public media service is opened.
- Audio is downloaded over HTTPS only from an allowlisted media host without forwarding OAuth or cookies. Each file is capped at 512 MiB against both declared and actual streamed bytes.
- Agent access defaults to non-content status and current-job summary actions. Full-archive `sync`, `search`, `get`, and `organize` require the administrator to set `allowAgentArchiveAccess: true`; evaluate prompt-injection exposure from untrusted transcripts before enabling it.
- Ordinary login and synchronization do not send meeting content to DeepSeek. Regeneration uses whichever model provider your DSH configuration selects.

See [Security](SECURITY.md) and the [Privacy notice](PRIVACY.md).

## Requirements

- Node.js 22 or newer.
- DSH `^0.4.0-rc.1`.
- A personal DingTalk account with access to the AI Minutes you intend to archive.
- Google Chrome for login and optional MP3 URL fallback. The current launcher targets `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` on macOS; other installations and platforms require adaptation and remain unverified.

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
        audioDownloadTimeoutMinutes: 10
```

`audioDownloadTimeoutMinutes` is independent of the ordinary API timeout and covers MP3 headers plus the complete response body. It defaults to 10 minutes and can be increased to 60 for slower connections.

Reauthentication follows the actual DingTalk session lifetime. A session cookie may have no expiry; the plugin records that as unknown rather than inventing a fixed lifetime. Reconnect when it expires and the local archive remains readable. **Disconnect** removes the saved personal-session credential but retains the archive.

## Network access

| Destination | Purpose |
| --- | --- |
| `shanji.dingtalk.com` | Personal web login, minutes pages, and optional browser-based MP3 URL discovery. |
| `webalfa-cm3.dingtalk.com` | Authenticated WS/LWP list, detail, and transcript requests. |
| `mozi-conf-tingwu.oss-cn-beijing.aliyuncs.com` | HTTPS download of cloud MP3 files. |
| `registry.npmjs.org` | Public latest-version metadata only. |
| `127.0.0.1` on an ephemeral port | Loopback-only connection to the plugin-owned Chrome DevTools Protocol. |
| The configured DSH model provider | Processes the selected record only after an explicit **Regenerate summary** action; ordinary login and synchronization never invoke it. |

## Important limitations

- This plugin uses undocumented personal web interfaces, not stable official OpenAPI. DingTalk changes can temporarily break synchronization until the plugin is adapted.
- Availability of a summary, full transcript, or MP3 depends on what DingTalk has generated and made visible to the account. An AI summary is never presented as a verbatim transcript.
- The current personal workflow is built around **DingTalk A1 Pro and personal AI Minutes** usage; other devices, account types, and platforms should not be assumed verified.
- Automated tests use synthetic data. Real-account verification records, known limitations, and outstanding acceptance items live in [Compatibility evidence](COMPATIBILITY.md), rather than dominating the product introduction.

## Develop and contribute

```sh
npm run check
npm test
npm pack --dry-run
```

Feedback and improvements are welcome through [Issues](https://github.com/antixiaoe/dsh-dingtalk-minutes/issues). Never post cookies, tokens, signed media URLs, or real meeting content.

More information: [Compatibility evidence](COMPATIBILITY.md) · [Changelog](CHANGELOG.md) · [Publishing checklist](PUBLISHING.md).

**If this plugin saves you from manually organizing recordings, consider starring the repository so more DingTalk users can discover it.**
