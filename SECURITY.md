# Security and privacy

## Credentials

AppKey, AppSecret, device SN, and optional operator UnionId are read and written through the DSH credential service. They are not placed in the bundle patch, source code, dashboard status responses, or archive index.

The local DSH credential provider protects its file for the current OS user, but Agent tool processes run as that same user. This is not an isolation boundary against a malicious process running as the same OS account.

## Local file access

The plugin writes only its configured archive directory (default `~/.dsh/dingtalk-minutes`) and uses the DSH credential store. The archive contains recording metadata, audio, transcripts, summaries, and search text. Record directories use stable hashes of DingTalk file IDs rather than unsanitized remote filenames.

Disabling or uninstalling the plugin stops future work but does not delete the archive or saved credentials. Remove those explicitly if you no longer need them.

## Network access

The plugin connects to:

- `https://api.dingtalk.com` for access tokens and DingTalk OpenAPI requests.
- HTTPS signed media URLs returned by DingTalk or an explicitly configured authorized `audioUrlTemplate`.
- `https://registry.npmjs.org` for the public latest-version manifest only; no device or user data accompanies this request.

It does not include telemetry, analytics, advertising, remote update code, shell execution, or install-time scripts. Meeting content is not sent to DeepSeek or an analytics service by this plugin.

## Browser and Host boundaries

- Dashboard data uses authenticated DSH Host Remote calls with strict descriptors.
- The local audio route requires an authenticated Harness Peer and serves only known record IDs.
- Audio responses reject HTML/JSON error pages and empty files; HTTP Range playback is supported.
- Plugin disposal aborts and awaits active synchronization before the replacement instance starts.

## Reporting

Do not include AppSecret, access tokens, signed media URLs, meeting content, or private file paths in public issues. Once the public repository is configured, use its private vulnerability reporting or Security Advisory flow for sensitive reports.
