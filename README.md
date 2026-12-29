# DingTalk Minutes for DeepSeek Harness

English | [中文](README.zh.md)

![Workflow illustration for archiving recordings, transcripts, and summaries locally](docs/preview.png)

An unofficial community plugin that synchronizes accessible DingTalk A1 recording metadata, original audio, transcript summaries, full ASR, and AI assistant summaries into a local searchable archive.

> Not affiliated with or endorsed by DingTalk, Alibaba, or DeepSeek. The image is a workflow illustration, not a screenshot of real meeting data.

## Features

- Reconcile recordings by device SN and deduplicate them by `fileId`.
- Check device visibility through the enterprise app without exposing user IDs or requiring manual access-token handling.
- Select auto-detection, A1, or A1 Pro; A1-series checks return the actual `deviceModel` without exposing union IDs.
- Reveal saved AppKey, SN, UnionId, and model in settings without exposing AppSecret or overwriting unsaved edits.
- Filter records with a right-aligned calendar popover supporting month navigation, custom start/end dates, range highlighting, and Today / 7-day / 30-day shortcuts; show an update bubble only when npm has a newer release.
- Save audio, Markdown, original ASR paragraph fields, AI summaries, and a local index.
- Search full text and filter by month or custom category.
- Edit local categories and tags without allowing later syncs to overwrite them.
- Browse a responsive dashboard with desktop list/detail layout and narrow-screen navigation.
- Use the `dingtalk_minutes` Agent tool for status, device checks, sync, search, detail, and organization.
- Keep credentials in the DSH credential store; no telemetry or analytics are included.

## Install

- In DeepSeek Harness, open **Plugins → Add plugin**, enter `dsh-dingtalk-minutes`, and install and enable it.
- For ordinary `dsh web`, run `dsh plugin --profile web add dsh-dingtalk-minutes`.
- For local source development, choose this directory through **Plugins → Add plugin**.

Open **DingTalk minutes** in the left sidebar after activation.

## Configure and synchronize

1. Create or select a DingTalk **internal enterprise application**.
2. Request `Dvi.A1Device.Read`, `Dvi.AudioDevice.Read`, `Dvi.Device.Audio.Read`, `Dvi.Audio.Analysis.Read`, and `Minutes.Content.Read` where applicable.
3. Enter the application AppKey, AppSecret, and device SN, then select auto-detection, A1, or A1 Pro. Do not put the AppSecret in chat or `cordis.patch.yml`.
4. To request full ASR, also enter an operator UnionId with access to the corresponding minutes.
5. Select **Check device** to verify SN visibility; the plugin obtains and refreshes access tokens automatically.
6. Select **Sync now** for a full reconciliation. Automatic rolling reconciliation runs while the Harness Host is running.

Original audio download may require a DingTalk organization allowlist. Full-minutes API eligibility and A1 Pro compatibility must be verified against the real organization and device.

## Local data and external access

| Area | Behavior |
| --- | --- |
| Credentials | AppKey, AppSecret, SN, and optional UnionId are resolved through the DSH credential store. Status responses expose only configured booleans. |
| Local archive | Defaults to `~/.dsh/dingtalk-minutes`; `dataDir` can override it. Contains an index and per-record audio, JSON, and Markdown files. |
| DingTalk API | Connects to `https://api.dingtalk.com` for tokens, recording lists, transcripts, summaries, and download information. |
| Version checks | Reads only the public `https://registry.npmjs.org/dsh-dingtalk-minutes/latest` metadata. No device or user data is sent with this request. |
| Audio bytes | Downloads HTTPS signed URLs returned by DingTalk. An advanced authorized `audioUrlTemplate` is available but normally left blank. |
| Local audio route | Requires an authenticated Harness Peer, resolves only known record IDs, and supports HTTP Range playback. |
| Telemetry | None. The plugin does not send archive content to DeepSeek or a third-party analytics service. |

Meeting recordings and transcripts are sensitive. Protect the local archive and review [Security and privacy](SECURITY.md).

## Important limitations

- A transcript summary is not a verbatim ASR transcript and is stored separately.
- Full ASR requires a `minutesId`, an operator UnionId, suitable visibility, and API eligibility.
- Original audio download may require an organization allowlist.
- Public API documentation defines `deviceType=A1`; A1 Pro compatibility needs real-device verification.
- The DVI `fileId` and assistant `openFileId` domains are not publicly guaranteed to be interchangeable. Records remain pending when the mapping cannot be resolved.
- Automatic sync runs only while the Harness Host is running.

## Configuration

```yaml
- insert:
    - id: dingtalk-minutes
      name: 'dsh-dingtalk-minutes'
      config:
        dataDir: ''
        autoSync: true
        pollIntervalMinutes: 5
        initialLookbackDays: 90
        requestTimeoutMs: 20000
        audioUrlTemplate: ''
```

## Verify

Requires Node.js 22 or newer.

```sh
npm run check
npm test
npm pack --dry-run
```

Tests use simulated DingTalk responses and temporary directories. They do not access real organization data. See [Compatibility evidence](COMPATIBILITY.md), [Changelog](CHANGELOG.md), and [Publishing](PUBLISHING.md).
