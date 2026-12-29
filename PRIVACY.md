# Privacy notice

## Data sent to DingTalk

To perform requested synchronization, the plugin sends the application credentials to DingTalk's token endpoint and sends device SN, time ranges, file IDs, minutes IDs, and operator UnionId to the relevant DingTalk APIs as required by each operation.

## Data stored on this machine

The archive may contain recording filenames, creator/user identifiers returned by DingTalk, timestamps, duration, audio, full transcripts, speakers, summaries, custom categories, tags, and full-text search content. The DSH credential store contains the connection values entered in the dashboard.

## Data not deliberately sent elsewhere

The plugin contains no analytics or telemetry and does not deliberately send archive content to DeepSeek or an unrelated third party. Signed audio download hosts are selected by DingTalk or by an explicitly configured authorized URL template.

## Retention and deletion

Automatic sync continues only while the plugin is enabled and the Harness Host is running. Disabling or uninstalling does not erase existing files or credentials. Delete the configured archive directory and the `DINGTALK_APP_KEY`, `DINGTALK_APP_SECRET`, `DINGTALK_A1_SN`, and optional `DINGTALK_UNION_ID` credential entries to remove local connection and archive data.

DingTalk's own retention and privacy policies apply to data stored by DingTalk.

## Version checks

The dashboard may read the public `dsh-dingtalk-minutes` latest-version metadata from `registry.npmjs.org`. This request contains no credentials, device identifiers, or archive content and is used only to show an update bubble when the published version is newer.
