![Workflow illustration for a local categorized DingTalk recording archive](preview.svg)

# Personal DingTalk AI Minutes, archived locally

Connect a personal DingTalk account with a QR code and archive available AI Minutes cloud audio, full ASR, speakers, and AI summaries in DeepSeek Harness. Search full text, filter by month/category/date range, inspect details, and play downloaded MP3 audio.

Cards provide six fixed local categories, visible click-to-edit tags, and a note action beside the title. Legacy custom categories remain until the corresponding record is explicitly changed. Cards display notes when present while detail retains the original DingTalk title. Categories, tags, and notes stay local, are not uploaded to DingTalk, and survive later synchronization.

A filter-aware overview provides six metrics, recent-duration bars, and a daily activity heatmap. An explicit **Regenerate summary** action creates a fresh session in the unique DINGTALK workspace and saves evidence-validated Markdown, structured JSON, and a visual SVG through chunked tool reads. The original DingTalk summary remains separate. Only this explicit action sends the selected record into the current DSH model context; ordinary login and sync do not invoke a model.

Version 0.4.0 uses the Shanji personal web account and WS/LWP interfaces. It does not require an enterprise AppKey/AppSecret, device SN, UnionId, OpenAPI permissions, or an audio allowlist. A personal A1 Pro cannot join an enterprise; this personal interoperability flow replaces the former enterprise-device integration. Existing legacy enterprise archives remain readable but no longer refresh.

The personal session token and required cookies stay in DSH credentials. The dedicated Chrome profile stays under the local `dataDir`; Chrome is used only for QR login and optional MP3 URL fallback, with loopback-only CDP and plugin-owned process cleanup. Routine sync runs only while the DSH Host is running. No telemetry is added, and login/sync does not send meeting content to DeepSeek.

> These are undocumented web interfaces, not stable official OpenAPI, and may require adaptation after DingTalk changes. A real personal account has synchronized three records with ready audio, transcripts, and AI summaries. Real desktop audible MP3 playback, cookie expiry/logout/revocation, and reauthentication remain **pending acceptance**. Real DSH sessions have saved Markdown, JSON, and SVG from both a synthetic DingTalk-AI-summary fallback and a real 5,702-character full-ASR source; long multi-chunk model sessions remain unverified. The former enterprise real-organization behavior was not verified either.

See the main [README](../README.md), [security boundaries](../SECURITY.md), [privacy notice](../PRIVACY.md), and [compatibility evidence](../COMPATIBILITY.md) for requirements, exact hosts, local paths, and pending checks.
